import { useState, useRef } from "react";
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
import { useOnboarding } from "../../../src/context/OnboardingContext";
import { api } from "../../../src/api/apiClient";
import {
  mapEmployeeData,
  mapDocumentType,
} from "../../../src/utils/dataMappers";
import { colors, spacing, typography } from "../../../src/theme";
import { RecentEmployeeStore } from "../../../src/utils/RecentEmployeeStore";
import { registrationDraft, isDraftStorageAvailable } from "../../../src/drafts/registrationDraft";
import {
  lightImpact,
  success,
  error as errorHaptic,
} from "../../../src/utils/haptics";

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value || "-"}</Text>
  </View>
);

export default function ReviewScreen() {
  const router = useRouter();
  const { data, updateData, resetData, ownerId } = useOnboarding();
  const submittingRef = useRef(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [registeredEmployeeId, setRegisteredEmployeeId] = useState<
    string | null
  >(null);
  const [isSelfieUploaded, setIsSelfieUploaded] = useState(false);
  const [completedDocUploads, setCompletedDocUploads] = useState<string[]>([]);

  const isEmergencySame =
    data.emergencyContact.name === data.nominee.name &&
    data.emergencyContact.relation === data.nominee.relation &&
    data.emergencyContact.mobile === data.nominee.mobile;

  const handleSubmit = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;

    lightImpact();
    setIsSubmitting(true);
    setErrorText(null);

    try {
      const secureDraft = !data.isEditMode && Platform.OS !== "web";
      if (secureDraft) {
        if (!(await isDraftStorageAvailable())) throw new Error("Secure draft storage unavailable. Please retry.");
        // A request can commit even if the response is lost. Until Scenario 1,
        // do not treat a previously submitted draft as a fresh registration.
        await registrationDraft.markStarted(ownerId);
      }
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

      if (
        data.selfieUri &&
        data.selfieUri !== "EXISTING" &&
        !isSelfieUploaded
      ) {
        await api.uploadSelfie(empId!, data.selfieUri);
        setIsSelfieUploaded(true);
      }

      const allSlots = data.documentsState.flatMap((g) =>
        g.slots.map((s) => ({ ...s, groupId: g.id })),
      );
      const docsToUpload = allSlots.filter(
        (slot) => slot.uri !== null && slot.uri !== "EXISTING",
      );

      for (let i = 0; i < docsToUpload.length; i++) {
        const slot = docsToUpload[i];
        if (completedDocUploads.includes(slot.id)) continue;

        const docType = mapDocumentType(slot.groupId);
        await api.uploadDocument(empId!, docType, slot.uri!, slot.id);
        setCompletedDocUploads((prev) => [...prev, slot.id]);
      }

      const finalDocNames = data.documentsState
        .filter((g) => g.slots.some((s) => s.uri !== null))
        .map((g) => g.title);

      updateData({ uploadedDocuments: finalDocNames });

      if (secureDraft) {
        try {
          await registrationDraft.clear(ownerId);
        } catch {
          // Never retry the already-completed server submission just to clear a local draft.
          Alert.alert("Application submitted", "The saved draft could not be fully cleared. Check My Applications before starting a new registration.");
        }
      }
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
      submittingRef.current = false;
    }
  };

  if (isSubmitting) {
    return (
      <Screen style={styles.loadingScreen} scrollable={false}>
        <View style={styles.loadingContent}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={styles.loaderIcon}
          />
          <Text style={styles.loadingTitle}>Submitting application...</Text>
          <Text style={styles.loadingSubtitle}>
            Please wait while your data and documents are uploaded safely.
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen scrollable={false} style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <SectionTitle
          title="Review Application"
          subtitle="Please verify all details before submitting."
          style={styles.sectionHeader}
        />

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Employment Details</Text>
          <DetailRow
            label="Date of Joining"
            value={data.employment.joiningDate}
          />
          <DetailRow label="Unit" value={data.employment.unit} />
          <DetailRow label="First Name" value={data.personal.firstName} />
          <DetailRow label="Surname" value={data.personal.surname} />
          <DetailRow label="Mobile Number" value={data.personal.mobile} />
          <DetailRow label="Gender" value={data.personal.gender} />
          <DetailRow label="Date of Birth" value={data.personal.dob} />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Personal Details</Text>
          <DetailRow label="Father's Name" value={data.personal.fatherName} />
          <DetailRow label="Mother's Name" value={data.personal.motherName} />
          {data.personal.gender === "Female" && (
            <DetailRow
              label="Husband's Name"
              value={data.personal.husbandName}
            />
          )}
          <DetailRow label="Blood Group" value={data.personal.bloodGroup} />
          <DetailRow
            label="Marital Status"
            value={data.personal.maritalStatus}
          />
          <DetailRow
            label="Highest Education"
            value={data.personal.highestEducation}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Identity Details</Text>
          <DetailRow label="Aadhaar" value={data.identity.aadhaar} />
          <DetailRow label="PAN" value={data.identity.pan} />
          <DetailRow label="UAN" value={data.identity.uan} />
          <DetailRow label="ESIC" value={data.identity.esic} />
          <DetailRow
            label="Driving Licence"
            value={data.identity.drivingLicence}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Permanent Address</Text>
          <Text style={styles.longText}>{data.address.permanent}</Text>
          <DetailRow label="City" value={data.address.city} />
          <DetailRow label="State" value={data.address.state} />
          <DetailRow label="PIN Code" value={data.address.pinCode} />
          <DetailRow
            label="Police Station"
            value={data.address.permanentPoliceStation}
          />

          <Text style={[styles.cardTitle, { marginTop: spacing.md }]}>
            Current Address
          </Text>
          {data.address.current === data.address.permanent ? (
            <Text style={styles.sameAsText}>Same as Permanent Address</Text>
          ) : (
            <>
              <Text style={styles.longText}>{data.address.current}</Text>
              <DetailRow label="City" value={data.address.currentCity} />
              <DetailRow label="State" value={data.address.currentState} />
              <DetailRow label="PIN Code" value={data.address.currentPinCode} />
            </>
          )}
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Bank Details</Text>
          <DetailRow
            label="Account Holder Name"
            value={data.bank.accountHolderName}
          />
          <DetailRow label="Bank Name" value={data.bank.bankName} />
          <DetailRow label="Account Number" value={data.bank.accountNumber} />
          <DetailRow label="IFSC Code" value={data.bank.ifsc} />
          <DetailRow label="MICR Code" value={data.bank.micr} />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Nominee Details</Text>
          <DetailRow label="Name" value={data.nominee.name} />
          <DetailRow label="Relationship" value={data.nominee.relation} />
          <DetailRow label="Mobile Number" value={data.nominee.mobile} />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Emergency Contact</Text>
          {isEmergencySame ? (
            <Text style={styles.sameAsText}>Same as Nominee Details</Text>
          ) : (
            <>
              <DetailRow
                label="Contact Name"
                value={data.emergencyContact.name}
              />
              <DetailRow
                label="Relationship"
                value={data.emergencyContact.relation}
              />
              <DetailRow
                label="Mobile Number"
                value={data.emergencyContact.mobile}
              />
            </>
          )}
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Selected Documents</Text>
          <View style={styles.docList}>
            {data.selfieUri && (
              <View style={styles.docItem}>
                <Text style={styles.docItemText}>• Employee Selfie</Text>
                <Text style={styles.docItemStatus}>Ready</Text>
              </View>
            )}
            {data.documentsState
              .filter((g) => g.slots.some((s) => s.uri !== null))
              .map((g) => (
                <View key={g.id} style={styles.docItem}>
                  <Text style={styles.docItemText}>• {g.title}</Text>
                  <Text style={styles.docItemStatus}>Ready</Text>
                </View>
              ))}
          </View>
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        {errorText ? <Text style={styles.errorBanner}>{errorText}</Text> : null}
        <View style={styles.btnRow}>
          <Button
            title="Back"
            variant="outline"
            onPress={() => router.back()}
            style={styles.halfBtn}
            disabled={isSubmitting}
          />
          <Button
            title="Submit"
            onPress={handleSubmit}
            style={styles.halfBtn}
            disabled={isSubmitting}
          />
        </View>
      </View>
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
  sectionHeader: { marginBottom: spacing.md },
  card: { padding: spacing.md, marginBottom: spacing.md },
  cardTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
    marginBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.xs,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.xs,
  },
  detailLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    flex: 1,
  },
  detailValue: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text,
    flex: 1,
    textAlign: "right",
    flexWrap: "wrap",
  },
  longText: {
    fontSize: typography.fontSize.sm,
    color: colors.text,
    marginBottom: spacing.sm,
    lineHeight: typography.lineHeight.sm,
  },
  sameAsText: {
    fontSize: typography.fontSize.sm,
    color: colors.primary,
    fontStyle: "italic",
    marginBottom: spacing.xs,
  },
  docList: { paddingTop: spacing.xs },
  docItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  docItemText: {
    fontSize: typography.fontSize.sm,
    color: colors.text,
    fontWeight: typography.fontWeight.medium,
  },
  docItemStatus: {
    fontSize: typography.fontSize.sm,
    color: "#166534",
    fontWeight: typography.fontWeight.bold,
  },
  footer: {
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === "ios" ? spacing.xl : spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  btnRow: { flexDirection: "row", gap: spacing.md },
  halfBtn: { flex: 1 },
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