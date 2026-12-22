import type { DocumentGroupState } from "../context/OnboardingContext";

// Never infer a front/back or numbered slot from document-type counts.
export function hydrateDocumentGroups(groups: DocumentGroupState[], existingSlots: string[]): DocumentGroupState[] {
  const received = new Set(existingSlots);
  return groups.map(group => ({
    ...group,
    slots: group.slots.map(slot => received.has(slot.id)
      ? {...slot, uri: "EXISTING", filename: "Previously Uploaded"}
      : {...slot}),
  }));
}
export function requiredDocumentsReady(groups: DocumentGroupState[], legacyAadhaarComplete = false, blockedSlots: string[] = []) {
  return groups.filter(group => group.required).every(group =>
    group.slots.every(slot => !!slot.uri || (group.id === "aadhaar" && legacyAadhaarComplete && blockedSlots.includes(slot.id))));
}
export function selectedCorrectionSlots(groups: DocumentGroupState[], selfieUri: string | null): string[] {
  return [
    ...(selfieUri && selfieUri !== "EXISTING" ? ["selfie"] : []),
    ...groups.flatMap(group => group.slots.filter(slot => slot.uri && slot.uri !== "EXISTING").map(slot => slot.id)),
  ];
}
