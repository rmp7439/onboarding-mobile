import type { EmployeeFormData } from "../types/EmployeeForm";

// Explicit allowlist: never serialize the onboarding context, session, or file URIs.
export const FORM_FIELDS = [
  "dateOfJoining", "unitSite", "firstName", "surname", "mobileNumber", "gender",
  "dateOfBirth", "fatherName", "motherName", "husbandName", "bloodGroup",
  "maritalStatus", "highestEducation", "aadhaarNumber", "panNumber", "uanNumber",
  "esicNumber", "drivingLicence", "permanentAddress", "currentAddress", "city",
  "state", "pinCode", "permanentPoliceStation", "currentCity", "currentState",
  "currentPinCode", "accountHolderName", "bankName", "accountNumber", "ifscCode",
  "micrCode", "nomineeName", "nomineeRelation", "nomineeMobile", "em1Name",
  "em1Relation", "em1Mobile",
] as const satisfies readonly (keyof EmployeeFormData)[];

export type RegistrationDraft = {
  version: 1;
  form: EmployeeFormData;
  step: number;
  submissionStarted: boolean;
  submission?: { id: string; slots: string[] };
};

export interface SecureValues {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

const CHUNK_SIZE = 600; // UTF-16 code units: safely below 2 KB even for Unicode.
const MAX_CHUNKS = 64;
type Slot = "a" | "b";
const opposite = (slot: Slot): Slot => slot === "a" ? "b" : "a";

function prefix(owner: string) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(owner)) throw new Error("Invalid draft owner");
  return "emp.registration.v1." + owner;
}

export function snapshot(form: EmployeeFormData, step: number, submissionStarted = false): RegistrationDraft {
  const safeForm = Object.fromEntries(FORM_FIELDS.map(field => {
    if (typeof form[field] !== "string") throw new Error("Invalid draft field");
    return [field, form[field]];
  })) as unknown as EmployeeFormData;
  if (!Number.isInteger(step) || step < 1 || step > 6) throw new Error("Invalid draft step");
  return { version: 1, form: safeForm, step, submissionStarted };
}

function decode(value: string): RegistrationDraft {
  const parsed = JSON.parse(value);
  if (parsed?.version !== 1 || typeof parsed.submissionStarted !== "boolean") {
    throw new Error("Unsupported draft");
  }
  const draft = snapshot(parsed.form, parsed.step, parsed.submissionStarted);
  if (parsed.submission !== undefined) {
    const { id, slots } = parsed.submission;
    if (!draft.submissionStarted || typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || !Array.isArray(slots) ||
        slots.length > 24 || slots.some((s: unknown) => typeof s !== "string" || !/^[a-z0-9_]+$/.test(s))) throw new Error("Invalid submission draft");
    draft.submission = { id, slots };
  }
  return draft;
}

// Split by Unicode code point so no native storage conversion splits surrogate pairs.
function chunks(value: string): string[] {
  const result: string[] = [];
  let part = "";
  for (const char of value) {
    if (part.length + char.length > CHUNK_SIZE) {
      result.push(part);
      part = "";
    }
    part += char;
  }
  if (part) result.push(part);
  if (result.length > MAX_CHUNKS) throw new Error("Draft is too large");
  return result;
}

export function createDraftStore(storage: SecureValues) {
  // Serialize all read/write/delete operations, including writes queued before logout.
  let pending: Promise<unknown> = Promise.resolve();
  const revisions = new Map<string, number>();
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const result = pending.then(fn);
    pending = result.catch(() => undefined);
    return result;
  };
  const revision = (owner: string) => revisions.get(owner) ?? 0;
  const active = async (base: string): Promise<Slot | null> => {
    const value = await storage.get(base + ".active");
    if (value === null || value === "none") return null;
    if (value !== "a" && value !== "b") throw new Error("Invalid draft pointer");
    return value;
  };
  const count = async (base: string, slot: Slot) => {
    const raw = await storage.get(base + "." + slot + ".count");
    if (raw === null) return 0;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1 || n > MAX_CHUNKS) throw new Error("Invalid draft size");
    return n;
  };
  const cleanup = async (base: string, slot: Slot) => {
    const n = await count(base, slot);
    for (let i = 0; i < n; i++) await storage.remove(base + "." + slot + "." + i);
    await storage.remove(base + "." + slot + ".count");
  };
  const read = async (base: string): Promise<RegistrationDraft | null> => {
    const slot = await active(base);
    if (!slot) return null;
    const n = await count(base, slot);
    if (!n) throw new Error("Missing draft");
    let value = "";
    for (let i = 0; i < n; i++) {
      const part = await storage.get(base + "." + slot + "." + i);
      if (part === null) throw new Error("Incomplete draft");
      value += part;
    }
    return decode(value);
  };
  const write = async (base: string, draft: RegistrationDraft) => {
    const parts = chunks(JSON.stringify(draft));
    const previous = await active(base);
    const next = previous ? opposite(previous) : "a";
    await cleanup(base, next);
    // Count first: interrupted staging can be removed on the next open/write.
    await storage.set(base + "." + next + ".count", String(parts.length));
    for (let i = 0; i < parts.length; i++) {
      await storage.set(base + "." + next + "." + i, parts[i]);
    }
    // Publish only after all encrypted chunks have been written.
    await storage.set(base + ".active", next);
    if (previous) await cleanup(base, previous);
  };
  return {
    open(owner: string) {
      return serial(async () => {
        const base = prefix(owner);
        const draft = await read(base);
        const slot = await active(base);
        if (slot) await cleanup(base, opposite(slot));
        else { await cleanup(base, "a"); await cleanup(base, "b"); }
        return { draft, revision: revision(owner) };
      });
    },
    save(owner: string, generation: number, form: EmployeeFormData, step: number) {
      const draft = snapshot(form, step);
      return serial(async () => {
        if (generation !== revision(owner)) return false;
        const base = prefix(owner);
        const existing = await read(base);
        if (existing?.submissionStarted) return false;
        if (!FORM_FIELDS.some(key => draft.form[key].length > 0) && !existing) return true;
        if (existing && JSON.stringify(existing) === JSON.stringify(draft)) return true;
        await write(base, draft);
        return true;
      });
    },
    markStarted(owner: string) {
      return serial(async () => {
        const base = prefix(owner);
        const draft = await read(base);
        if (!draft) throw new Error("Registration draft unavailable");
        if (!draft.submissionStarted) await write(base, { ...draft, submissionStarted: true });
      });
    },
    beginSubmission(owner: string, id: string, slots: string[]) {
      return serial(async () => {
        const base = prefix(owner);
        const draft = await read(base);
        if (!draft) throw new Error("Registration draft unavailable");
        if (draft.submission) return draft.submission;
        if (draft.submissionStarted) throw new Error("Check My Applications for the previous submission first.");
        const submission = { id, slots: [...slots] };
        await write(base, { ...draft, submissionStarted: true, submission });
        return submission;
      });
    },
    clear(owner: string) {
      return serial(async () => {
        const base = prefix(owner);
        await storage.set(base + ".active", "none");
        revisions.set(owner, revision(owner) + 1);
        await cleanup(base, "a");
        await cleanup(base, "b");
      });
    },
  };
}
