import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, AppState, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import * as Network from "expo-network";
import { ConnectivityWake } from "../../../src/api/connectivityWake";
import { Button, Card, Screen, SectionTitle } from "../../../src/components";
import { RetrySchedule } from "../../../src/api/retrySchedule";
import { api, ApiRequestError, SubmissionStatus } from "../../../src/api/apiClient";
import { useOnboarding } from "../../../src/context/OnboardingContext";
import { registrationDraft } from "../../../src/drafts/registrationDraft";
import { formToOnboarding, mapEmployeeData } from "../../../src/utils/dataMappers";
import { useImagePickerAction } from "../../../src/hooks/useImagePickerAction";
import { RecentEmployeeStore } from "../../../src/utils/RecentEmployeeStore";
import { colors, spacing } from "../../../src/theme";

const label = (slot: string) => slot === "selfie" ? "Employee photograph" :
  slot.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());

export default function ResumeRegistration() {
  const { id: param, mode } = useLocalSearchParams<{id: string; mode?: string}>();
  const id = typeof param === "string" ? param : "";
  return <ResumeSubmission key={id} id={id} correction={mode === "correction"} />;
}
function ResumeSubmission({id, correction}: {id: string; correction: boolean}) {
  const router = useRouter();
  const { ownerId, data, resetData } = useOnboarding();
  const { openPicker, PickerComponent } = useImagePickerAction();
  const [files, setFiles] = useState<Record<string, string>>(() => {
    if (data.registrationSubmissionId !== id) return {};
    return Object.fromEntries([
      ...(data.selfieUri && data.selfieUri !== "EXISTING" ? [["selfie", data.selfieUri]] : []),
      ...data.documentsState.flatMap(g => g.slots.filter(s => s.uri && s.uri !== "EXISTING").map(s => [s.id, s.uri!])),
    ]);
  });
  const [status, setStatus] = useState<SubmissionStatus | null>(null);
  const [message, setMessage] = useState("");
  const [otherId, setOtherId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [focused, setFocused] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === "active");
  const running = useRef(false);
  const needsPass = useRef(false);
  const alive = useRef(true);
  const enabled = useRef(false);
  const retry = useRef(new RetrySchedule());
  const connectivity = useRef(new ConnectivityWake());
  const reconnectPending = useRef(false);
  const discardRequested = useRef(false);

  useEffect(() => {
    alive.current = true;
    const subscription = AppState.addEventListener("change", state => {
      if (state !== "active") enabled.current = false;
      setForeground(state === "active");
      if (state === "active" && reconnectPending.current && retry.current.canWakeOnConnection) setTick(v => v + 1);
    });
    return () => { alive.current = false; enabled.current = false; retry.current.cancel(); subscription.remove(); };
  }, []);
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => { enabled.current = false; setFocused(false); };
  }, []));

  useEffect(() => {
    if (!focused || !foreground) return;
    const timer = setInterval(() => {
      if (retry.current.takeDue(enabled.current && !discardRequested.current, running.current)) {
        if (__DEV__) console.info("[Recovery] scheduled retry");
        setTick(v => v + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [focused, foreground]);

  useEffect(() => {
    let mounted = true;
    let version = 0;
    let polling = false;
    let lastSummary = "";
    const observe = (state: Network.NetworkState) => {
      if (!mounted) return;
      const summary = `${state.type ?? "unknown"} / ${state.isConnected ?? "unknown"}`;
      if (__DEV__ && summary !== lastSummary) console.info("[Recovery] native connectivity", summary);
      lastSummary = summary;
      if (!connectivity.current.observe(state)) return;
      if (__DEV__) console.info("[Recovery] network restored or changed");
      if (discardRequested.current || !retry.current.canWakeOnConnection) return;
      reconnectPending.current = true;
      if (enabled.current && !running.current) setTick(v => v + 1);
    };
    const sample = async () => {
      if (!mounted || polling) return;
      polling = true;
      const before = version;
      try {
        const state = await Network.getNetworkStateAsync();
        if (mounted && version === before) observe(state);
      } catch { /* The bounded retry schedule is still available. */ }
      finally { polling = false; }
    };
    // Listener handles immediate connectivity changes; polling covers a native
    // event lost during system UI transitions or JS suspension.
    const subscription = Network.addNetworkStateListener(state => {
      version++;
      observe(state);
    });
    void sample();
    const timer = setInterval(() => {
      if (enabled.current) void sample();
    }, 2000);
    return () => { mounted = false; subscription.remove(); clearInterval(timer); };
  }, []);

  const finishLocal = async (next: SubmissionStatus) => {
    if (!correction && !next.correctionEmployeeId) {
      const { draft } = await registrationDraft.open(ownerId);
      if (draft?.submission?.id === id) await registrationDraft.clear(ownerId);
    }
    if (next.state === "COMPLETED") {
      try { await RecentEmployeeStore.saveId(next.correctionEmployeeId || id); } catch { /* not required for completion */ }
    }
    if (!alive.current || !enabled.current) return;
    resetData();
    if ((correction || next.correctionEmployeeId) && next.state === "COMPLETED") Alert.alert("Success", "Application resubmitted successfully.");
    router.replace(next.state === "COMPLETED" && !correction && !next.correctionEmployeeId ? "/(onboarding)/new-guard/success" : "/(onboarding)/home");
  };

  useEffect(() => {
    enabled.current = focused && foreground;
    if (!enabled.current || discardRequested.current || !id) return;
    if (running.current) { needsPass.current = true; return; }
    needsPass.current = false;
    reconnectPending.current = false;
    retry.current.cancel();
    running.current = true;
    setBusy(true);
    setMessage("");
    if (__DEV__) console.info("[Recovery] upload pass started");
    const work = async () => {
      let current: SubmissionStatus;
      try {
        current = await api.getSubmission(ownerId, id);
      } catch (e) {
        if (!(e instanceof ApiRequestError) || e.status !== 404) throw e;
        if (correction) throw new Error("Correction not found. Reopen the application.");
        const { draft } = await registrationDraft.open(ownerId);
        if (!draft?.submission || draft.submission.id !== id) throw new Error("Saved submission was not found.");
        if (!enabled.current) return;
        try {
          current = await api.startSubmission(ownerId, id, mapEmployeeData(formToOnboarding(draft.form)), draft.submission.slots);
        } catch (err) {
          if (err instanceof ApiRequestError && err.status === 409) {
            const existing = await api.currentSubmission(ownerId);
            if (existing && existing.id !== id) setOtherId(existing.id);
          }
          throw err;
        }
      }
      if (!alive.current) return;
      setStatus(current);
      if (current.state === "COMPLETED" || current.state === "DISCARDED") {
        await finishLocal(current);
        return;
      }
      if (current.state === "DISCARDING") {
        setMessage("Discard was interrupted. Tap Discard to finish removing the saved submission.");
        return;
      }
      for (const slot of current.slots) {
        if (!enabled.current || discardRequested.current) return;
        if (current.received.includes(slot) || !files[slot]) continue;
        try {
          current = await api.uploadSubmissionFile(ownerId, id, slot, files[slot]);
          if (!alive.current) return;
          setStatus(current);
          if (current.state !== "ACTIVE") break;
        } catch (e) {
          if (e instanceof ApiRequestError && (e.status === 400 || e.status === 413 || e.status === 422)) {
            setFiles(prev => { const next = {...prev}; delete next[slot]; return next; });
            setMessage("Select the missing or invalid file again.");
            return;
          }
          throw e;
        }
      }
      if (!enabled.current || discardRequested.current) return;
      if (current.state === "ACTIVE" && current.slots.every(slot => current.received.includes(slot))) {
        current = await api.completeSubmission(ownerId, id);
        if (!alive.current) return;
        setStatus(current);
      }
      if (current.state === "COMPLETED" || current.state === "DISCARDED") await finishLocal(current);
      retry.current.reset();
    };
    work().catch(e => {
      if (!alive.current) return;
      const retryable = e instanceof ApiRequestError && e.retryable;
      setMessage(retryable ? "Connection or service interrupted. Retrying automatically while this screen is open." :
        e instanceof Error ? e.message : "Unable to resume. Please retry.");
      if (__DEV__) console.info("[Recovery] pass failed", retryable ? "retryable" : "not retryable", e instanceof ApiRequestError ? e.status : "unexpected");
      if (retryable && !discardRequested.current) {
        if (e.status === 0) connectivity.current.transportFailed();
        retry.current.failed(e.status);
      }
    }).finally(() => {
      running.current = false;
      if (alive.current) {
        setBusy(false);
        if (enabled.current && !discardRequested.current &&
          ((reconnectPending.current && retry.current.canWakeOnConnection) ||
           (needsPass.current && !retry.current.pending))) setTick(v => v + 1);
      }
    });
    // A due foreground retry, explicit retry, changed file or focus change starts a pass.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, ownerId, files, tick, focused, foreground, correction]);

  const discard = () => Alert.alert(correction ? "Discard unfinished correction?" : "Discard unfinished submission?",
    correction ? "Only staged changes will be removed. The existing employee and documents will remain unchanged." : "The saved employee details and uploaded files will be permanently removed. Completed applications cannot be discarded.",
    [{text: "Cancel", style: "cancel"}, {text: "Discard", style: "destructive", onPress: async () => {
      if (running.current) return;
      discardRequested.current = true;
      reconnectPending.current = false;
      retry.current.cancel();
      setBusy(true);
      try {
        const next = await api.discardSubmission(ownerId, id);
        setStatus(next);
        await finishLocal(next);
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "Discard interrupted. Please retry.");
      } finally {
        discardRequested.current = false;
        if (alive.current) setBusy(false);
      }
    }}]);

  return (
    <Screen>
      <SectionTitle title={correction ? "Finish correction" : "Finish registration"} subtitle={correction ? "Existing documents remain unchanged until all selected corrections are uploaded and submitted." : "Your application will be sent for admin review only once all selected files are uploaded."} />
      {busy && <ActivityIndicator color={colors.primary} />}
      {status && <Card>
        <Text style={{color: colors.text, marginBottom: spacing.sm}}>{status.received.length} of {status.slots.length} files uploaded</Text>
        {status.slots.map(slot => <View key={slot} style={{marginBottom: spacing.sm}}>
          <Text style={{color: colors.text}}>{label(slot)} — {status.received.includes(slot) ? "Uploaded" : files[slot] ? "Ready to upload" : "Missing"}</Text>
          {status.state === "ACTIVE" && !status.received.includes(slot) && <Button
            title={files[slot] ? "Select different file" : "Select file"}
            disabled={busy}
            variant="outline"
            onPress={() => openPicker(slot === "selfie" ? "profile" : "document", uri => {
              retry.current.cancel(); setFiles(prev => ({...prev, [slot]: uri}));
            })}
          />}
        </View>)}
      </Card>}
      {otherId && <Button title="Resume existing server submission" disabled={busy} onPress={() => router.replace({pathname: "/(onboarding)/new-guard/resume", params: {id: otherId}})} />}
      {!!message && <Text accessibilityLiveRegion="polite" style={{color: colors.text, marginVertical: spacing.md}}>{message}</Text>}
      {status?.state !== "DISCARDING" && <Button title="Retry now" disabled={busy} onPress={() => { retry.current.cancel(); setTick(v => v + 1); }} />}
      {status?.state !== "COMPLETED" && status?.state !== "DISCARDED" && <Button title="Discard unfinished submission" variant="outline" disabled={busy} onPress={discard} />}
      <Button title="Return to dashboard" variant="outline" onPress={() => router.replace("/(onboarding)/home")} />
      {PickerComponent}
    </Screen>
  );
}
