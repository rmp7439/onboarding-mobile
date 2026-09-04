import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, Platform } from "react-native";
import { useRouter } from "expo-router";
import { Screen, Card, SectionTitle, Button } from "../../../src/components";
import { useImagePickerAction } from "../../../src/hooks/useImagePickerAction";
import {
  useOnboarding,
  DocumentGroupState,
} from "../../../src/context/OnboardingContext";
import { colors, spacing, typography, radius } from "../../../src/theme";
import { lightImpact } from "../../../src/utils/haptics";

const INITIAL_DOCUMENTS: DocumentGroupState[] = [
  {
    id: "aadhaar",
    title: "Aadhaar Card",
    required: true,
    slots: [
      { id: "aadhaar_front", label: "Front Image", uri: null, filename: null },
      { id: "aadhaar_back", label: "Back Image", uri: null, filename: null },
    ],
  },
  {
    id: "pan",
    title: "PAN Card",
    required: false,
    slots: [{ id: "pan_main", label: "", uri: null, filename: null }],
  },
  {
    id: "voter",
    title: "Voter ID",
    required: false,
    slots: [
      { id: "voter_front", label: "Front Image", uri: null, filename: null },
      { id: "voter_back", label: "Back Image", uri: null, filename: null },
    ],
  },
  {
    id: "driving",
    title: "Driving Licence",
    required: false,
    slots: [
      { id: "driving_front", label: "Front Image", uri: null, filename: null },
      { id: "driving_back", label: "Back Image", uri: null, filename: null },
    ],
  },
  {
    id: "discharge",
    title: "Discharge Book",
    required: false,
    slots: [
      { id: "discharge_1", label: "Page 1", uri: null, filename: null },
      { id: "discharge_2", label: "Page 2", uri: null, filename: null },
      { id: "discharge_3", label: "Page 3", uri: null, filename: null },
      { id: "discharge_4", label: "Page 4", uri: null, filename: null },
      { id: "discharge_5", label: "Page 5", uri: null, filename: null },
    ],
  },
  {
    id: "bank",
    title: "Bank Passbook",
    required: false,
    slots: [{ id: "bank_main", label: "", uri: null, filename: null }],
  },
  {
    id: "education",
    title: "Education Proof",
    required: false,
    slots: [{ id: "education_main", label: "", uri: null, filename: null }],
  },
  {
    id: "others",
    title: "Others",
    required: false,
    slots: [
      { id: "others_1", label: "Others 1", uri: null, filename: null },
      { id: "others_2", label: "Others 2", uri: null, filename: null },
      { id: "others_3", label: "Others 3", uri: null, filename: null },
    ],
  },
  {
    id: "forms",
    title: "Forms",
    required: false,
    slots: [
      { id: "form_1", label: "Form 1", uri: null, filename: null },
      { id: "form_2", label: "Form 2", uri: null, filename: null },
      { id: "form_3", label: "Form 3", uri: null, filename: null },
    ],
  },
];

export default function DocumentsScreen() {
  const router = useRouter();
  const { data, updateData } = useOnboarding();
  const { openPicker, PickerComponent } = useImagePickerAction();

  // Initialize from context if we returned via "Back", else fallback to INITIAL
  const [documents, setDocuments] = useState<DocumentGroupState[]>(
    data.documentsState && data.documentsState.length > 0
      ? data.documentsState
      : INITIAL_DOCUMENTS,
  );

  useEffect(() => {
    // Only run this initialization if we haven't already populated documentsState
    if (
      data.isEditMode &&
      data.existingDocuments &&
      data.existingDocuments.length > 0 &&
      (!data.documentsState || data.documentsState.length === 0)
    ) {
      const backendToFrontendMap: Record<string, string> = {
        AADHAAR: "aadhaar",
        PAN: "pan",
        DRIVING_LICENSE: "driving",
        BANK_PASSBOOK: "bank",
        EDUCATION: "education",
        VOTER_ID: "voter",
        DISCHARGE_BOOK: "discharge",
        OTHER: "others",
        FORM: "forms",
      };

      const typeCounts: Record<string, number> = {};
      data.existingDocuments.forEach((type) => {
        const frontendId = backendToFrontendMap[type];
        if (frontendId) {
          typeCounts[frontendId] = (typeCounts[frontendId] || 0) + 1;
        }
      });

      setDocuments((prev) =>
        prev.map((group) => {
          const count = typeCounts[group.id] || 0;
          if (count > 0) {
            let markedCount = 0;
            return {
              ...group,
              slots: group.slots.map((slot) => {
                if (!slot.uri && markedCount < count) {
                  markedCount++;
                  return {
                    ...slot,
                    uri: "EXISTING",
                    filename: "Previously Uploaded",
                  };
                }
                return slot;
              }),
            };
          }
          return group;
        }),
      );
    }
  }, [data.isEditMode, data.existingDocuments, data.documentsState]);

  const handlePickImage = (
    groupId: string,
    slotId: string,
    uri: string,
    filename: string,
  ) => {
    setDocuments((prev) =>
      prev.map((group) => {
        if (group.id === groupId) {
          return {
            ...group,
            slots: group.slots.map((slot) =>
              slot.id === slotId ? { ...slot, uri, filename } : slot,
            ),
          };
        }
        return group;
      }),
    );
  };

  const handleContinueToReview = () => {
    lightImpact();
    // Save current document selections so Review screen can use them
    updateData({ documentsState: documents });
    router.push("/(onboarding)/new-guard/review");
  };

  const requiredGroups = documents.filter((g) => g.required);
  const optionalGroups = documents.filter((g) => !g.required);

  const isContinueEnabled = requiredGroups.every((g) =>
    g.slots.every((s) => s.uri !== null),
  );

  const renderDocumentGroup = (group: DocumentGroupState) => (
    <Card key={group.id} style={styles.groupCard}>
      <View style={styles.groupHeader}>
        <Text style={styles.groupTitle}>{group.title}</Text>
        {group.required && <Text style={styles.requiredBadge}>Required</Text>}
      </View>

      {group.slots.map((slot, index) => {
        const isLast = index === group.slots.length - 1;
        return (
          <View
            key={slot.id}
            style={[styles.slotContainer, !isLast && styles.slotBorder]}
          >
            <View style={styles.slotHeaderRow}>
              {slot.label ? (
                <Text style={styles.slotLabel}>{slot.label}</Text>
              ) : (
                <View />
              )}
              {slot.uri ? (
                <Text style={styles.statusUploaded}>✓ Uploaded</Text>
              ) : (
                <Text style={styles.statusNotUploaded}>○ Not Uploaded</Text>
              )}
            </View>

            <Button
              title={slot.uri ? "Replace" : "Upload"}
              variant={slot.uri ? "outline" : "primary"}
              onPress={() => {
                lightImpact();
                openPicker("document", (uri, filename) =>
                  handlePickImage(group.id, slot.id, uri, filename),
                );
              }}
              style={styles.actionBtn}
            />
          </View>
        );
      })}
    </Card>
  );

  return (
    <Screen scrollable={false} style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <SectionTitle title="Required Documents" style={styles.sectionHeader} />
        {requiredGroups.map(renderDocumentGroup)}

        {optionalGroups.length > 0 && (
          <>
            <SectionTitle
              title="Additional Documents"
              style={[styles.sectionHeader, styles.marginTop]}
            />
            {optionalGroups.map(renderDocumentGroup)}
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Review Application"
          onPress={handleContinueToReview}
          disabled={!isContinueEnabled}
          style={styles.fullButton}
        />
      </View>
      {PickerComponent}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingTop: spacing.md,
    paddingBottom: spacing["2xl"],
  },
  sectionHeader: { marginBottom: spacing.sm },
  marginTop: { marginTop: spacing.xl },
  groupCard: { padding: spacing.md, marginBottom: spacing.md },
  groupHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  groupTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
  },
  requiredBadge: {
    fontSize: typography.fontSize.xs,
    color: colors.error,
    fontWeight: typography.fontWeight.bold,
    textTransform: "uppercase",
  },
  slotContainer: { paddingVertical: spacing.md },
  slotBorder: { borderBottomWidth: 1, borderBottomColor: "rgba(0,0,0,0.05)" },
  slotHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  slotLabel: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textSecondary,
  },
  statusUploaded: {
    color: "#166534",
    fontWeight: typography.fontWeight.bold,
    fontSize: typography.fontSize.sm,
  },
  statusNotUploaded: {
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
    fontSize: typography.fontSize.sm,
  },
  actionBtn: { height: 44, width: "100%" },
  footer: {
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === "ios" ? spacing.xl : spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  fullButton: { width: "100%" },
});