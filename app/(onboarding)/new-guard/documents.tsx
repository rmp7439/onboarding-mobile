import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Screen, Card, SectionTitle, Button } from "../../../src/components";
import { useImagePickerAction } from "../../../src/hooks/useImagePickerAction";
import { useOnboarding } from "../../../src/context/OnboardingContext";
import { api } from "../../../src/api/apiClient";
import {
  mapEmployeeData,
  mapDocumentType,
} from "../../../src/utils/dataMappers";
import { colors, spacing, typography, radius } from "../../../src/theme";
import { RecentEmployeeStore } from "../../../src/utils/RecentEmployeeStore";
import {
  lightImpact,
  success,
  error as errorHaptic,
} from "../../../src/utils/haptics";

interface DocumentSlot {
  id: string;
  label: string;
  uri: string | null;
  filename: string | null;
}

interface DocumentGroup {
  id: string;
  title: string;
  required: boolean;
  slots: DocumentSlot[];
}

const INITIAL_DOCUMENTS: DocumentGroup[] = [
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
  const { data, updateData, resetData } = useOnboarding();
  const { openPicker, PickerComponent } = useImagePickerAction();

  const [documents, setDocuments] = useState<DocumentGroup[]>(INITIAL_DOCUMENTS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [registeredEmployeeId, setRegisteredEmployeeId] = useState<string | null>(null);
  const [isSelfieUploaded, setIsSelfieUploaded] = useState(false);
  const [completedDocUploads, setCompletedDocUploads] = useState<string[]>([]);

  useEffect(() => {
    if (data.isEditMode && data.existingDocuments && data.existingDocuments.length > 0) {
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

      // 1. Count occurrences of each document type to handle multiple "OTHER" records
      const typeCounts: Record<string, number> = {};
      data.existingDocuments.forEach((type) => {
        const frontendId = backendToFrontendMap[type];
        if (frontendId) {
          typeCounts[frontendId] = (typeCounts[frontendId] || 0) + 1;
        }
      });

      // 2. Mark exactly the number of slots corresponding to the backend count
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
                  return { ...slot, uri: "EXISTING", filename: "Previously Uploaded" };
                }
                return slot;
              }),
            };
          }
          return group;
        })
      );
    }
  }, [data.isEditMode, data.existingDocuments]);

  const handlePickImage = (groupId: string, slotId: string, uri: string, filename: string) => {
    setErrorText(null);
    setDocuments((prev) =>
      prev.map((group) => {
        if (group.id === groupId) {
          return {
            ...group,
            slots: group.slots.map((slot) =>
              slot.id === slotId ? { ...slot, uri, filename } : slot
            ),
          };
        }
        return group;
      })
    );
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    lightImpact();
    setIsSubmitting(true);
    setErrorText(null);

    try {
      let empId = registeredEmployeeId;
      const mappedData = mapEmployeeData(data);

      if (data.isEditMode && data.editEmployeeId) {
        empId = data.editEmployeeId;
        await api.updateEmployee(empId, mappedData);
      } else {
        if (!empId) {
          const result = await api.registerEmployee(mappedData);
          empId = result.id;
          setRegisteredEmployeeId(empId);
          await RecentEmployeeStore.saveId(result.id);
        }
      }

      if (data.selfieUri && data.selfieUri !== "EXISTING" && !isSelfieUploaded) {
        await api.uploadSelfie(empId!, data.selfieUri);
        setIsSelfieUploaded(true);
      }

      const allSlots = documents.flatMap((g) => g.slots.map((s) => ({ ...s, groupId: g.id })));
      const docsToUpload = allSlots.filter((slot) => slot.uri !== null && slot.uri !== "EXISTING");

      for (let i = 0; i < docsToUpload.length; i++) {
        const slot = docsToUpload[i];
        if (completedDocUploads.includes(slot.id)) continue;

        const docType = mapDocumentType(slot.groupId);
        // Pass the exact slot.id (e.g. form_1, others_2) 
        await api.uploadDocument(empId!, docType, slot.uri!, slot.id);
        setCompletedDocUploads((prev) => [...prev, slot.id]);
      }

      const finalDocNames = documents
        .filter((g) => g.slots.some((s) => s.uri !== null))
        .map((g) => g.title);
      updateData({ uploadedDocuments: finalDocNames });

      success();

      if (data.isEditMode) {
        Alert.alert("Success", "Application resubmitted successfully.", [
          {
            text: "OK",
            onPress: () => {
              resetData();
              router.replace("/(onboarding)/home");
            },
          },
        ]);
      } else {
        router.push("/(onboarding)/new-guard/success");
      }
    } catch (error: any) {
      errorHaptic();
      setErrorText(error.message || "An unexpected error occurred.");
      setIsSubmitting(false);
    }
  };

  if (isSubmitting) {
    return (
      <Screen style={styles.loadingScreen} scrollable={false}>
        <View style={styles.loadingContent}>
          <ActivityIndicator size="large" color={colors.primary} style={styles.loaderIcon} />
          <Text style={styles.loadingTitle}>Uploading documents...</Text>
          <Text style={styles.loadingSubtitle}>
            Please wait while your documents are being uploaded.
          </Text>
        </View>
      </Screen>
    );
  }

  const requiredGroups = documents.filter((g) => g.required);
  const optionalGroups = documents.filter((g) => !g.required);

  const isContinueEnabled = requiredGroups.every((g) =>
    g.slots.every((s) => s.uri !== null)
  );

  const renderDocumentGroup = (group: DocumentGroup) => (
    <Card key={group.id} style={styles.groupCard}>
      <View style={styles.groupHeader}>
        <Text style={styles.groupTitle}>{group.title}</Text>
        {group.required && <Text style={styles.requiredBadge}>Required</Text>}
      </View>

      {group.slots.map((slot, index) => {
        const isLast = index === group.slots.length - 1;
        return (
          <View key={slot.id} style={[styles.slotContainer, !isLast && styles.slotBorder]}>
            <View style={styles.slotHeaderRow}>
              {slot.label ? <Text style={styles.slotLabel}>{slot.label}</Text> : <View />}
              {slot.uri ? (
                <Text style={styles.statusUploaded}>✓ Uploaded</Text>
              ) : (
                <Text style={styles.statusNotUploaded}>○ Not Uploaded</Text>
              )}
            </View>

            <Button
              title={slot.uri ? "Replace" : "Upload"}
              variant={slot.uri ? "outline" : "primary"}
              disabled={isSubmitting}
              onPress={() => {
                lightImpact();
                openPicker("document", (uri, filename) =>
                  handlePickImage(group.id, slot.id, uri, filename)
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
        {errorText ? <Text style={styles.errorBanner}>{errorText}</Text> : null}
        <Button
          title={errorText ? "Retry Failed Uploads" : "Submit"}
          onPress={handleSubmit}
          disabled={!isContinueEnabled || isSubmitting}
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
  
  groupCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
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
  
  slotContainer: {
    paddingVertical: spacing.md,
  },
  slotBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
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
  errorBanner: {
    textAlign: "center",
    color: colors.error,
    fontSize: typography.fontSize.sm,
    marginBottom: spacing.sm,
    fontWeight: typography.fontWeight.medium,
  },
  loadingScreen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },
  loadingContent: { alignItems: "center", paddingHorizontal: spacing.xl },
  loaderIcon: { marginBottom: spacing.xl, transform: [{ scale: 1.5 }] },
  loadingTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  loadingSubtitle: {
    fontSize: typography.fontSize.md,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: typography.lineHeight.md,
  },
});