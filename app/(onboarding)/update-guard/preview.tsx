import { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Text,
  Image,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Screen, Card, SectionTitle, Button } from "../../../src/components";
import { colors, spacing, typography, radius } from "../../../src/theme";
import { useOnboarding } from "../../../src/context/OnboardingContext";
import { api } from "../../../src/api/apiClient";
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

export default function UpdateEmployeePreviewScreen() {
  const router = useRouter();
  const { data } = useOnboarding();
  const updationData = data.updationData;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    lightImpact();
    setIsSubmitting(true);
    setErrorText(null);

    try {
      const result = await api.submitEmployeeUpdate({
        employeeCode: updationData.employeeCode,
        firstName: updationData.firstName,
        surname: updationData.surname,
        fatherName: updationData.fatherName,
        updateFor: updationData.updateFor,
        bank: updationData.bank,
        mobile: updationData.mobile,
        aadhaar: updationData.aadhaar,
        other: { description: updationData.other.description },
      });

      const empId = result.employeeId;

      if (
        updationData.updateFor === "Bank Details" &&
        updationData.bankDocumentUri
      ) {
        await api.uploadDocument(
          empId,
          "BANK_PASSBOOK",
          updationData.bankDocumentUri,
          "main",
        );
      } else if (updationData.updateFor === "Aadhar Details") {
        if (updationData.aadhaar.frontUri) {
          await api.uploadDocument(
            empId,
            "AADHAAR",
            updationData.aadhaar.frontUri,
            "aadhaar_front",
          );
        }
        if (updationData.aadhaar.backUri) {
          await api.uploadDocument(
            empId,
            "AADHAAR",
            updationData.aadhaar.backUri,
            "aadhaar_back",
          );
        }
      } else if (updationData.updateFor === "Other Updates") {
        for (let i = 0; i < 5; i++) {
          const doc = updationData.other.documents[i];
          if (doc && doc.uri) {
            await api.uploadDocument(empId, "OTHER", doc.uri, `other_${i + 1}`);
          }
        }
      }

      success();
      router.push("/(onboarding)/update-guard/success");
    } catch (err: any) {
      errorHaptic();
      setErrorText(err.message || "Failed to submit update request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderDocumentPreview = (
    uri: string | null,
    filename: string | null,
    label: string,
  ) => {
    if (!uri) return null;
    const isPdf = filename?.toLowerCase().endsWith(".pdf");
    return (
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>{label}</Text>
        <View style={styles.imagePreviewContainer}>
          {isPdf ? (
            <View style={styles.pdfPreview}>
              <Text style={styles.pdfText}>📄 PDF Document</Text>
            </View>
          ) : (
            <Image
              source={{ uri }}
              style={styles.imagePreview}
              resizeMode="cover"
            />
          )}
          <Text style={styles.filenameText} numberOfLines={1}>
            {filename}
          </Text>
        </View>
      </Card>
    );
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
          <Text style={styles.loadingTitle}>Submitting Update...</Text>
          <Text style={styles.loadingSubtitle}>
            Please wait while files safely upload.
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen scrollable={false} style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <SectionTitle
          title="Review Updation"
          subtitle="Please verify details before submitting."
          style={styles.header}
        />

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Employee Identity</Text>
          <DetailRow label="Employee Code" value={updationData.employeeCode} />
          <DetailRow label="First Name" value={updationData.firstName} />
          <DetailRow label="Surname" value={updationData.surname} />
          <DetailRow label="Father Name" value={updationData.fatherName} />
          <DetailRow label="Update Requested" value={updationData.updateFor} />
        </Card>

        {updationData.updateFor === "Bank Details" && (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Bank Details</Text>
            <DetailRow
              label="Account Holder Name"
              value={updationData.bank.accountHolderName}
            />
            <DetailRow label="Bank Name" value={updationData.bank.bankName} />
            <DetailRow
              label="Account Number"
              value={updationData.bank.accountNumber}
            />
            <DetailRow label="IFSC Code" value={updationData.bank.ifsc} />
            <DetailRow label="MICR Code" value={updationData.bank.micr} />
          </Card>
        )}

        {updationData.updateFor === "Mobile Number" && (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Mobile Details</Text>
            <DetailRow
              label="New Mobile Number"
              value={`+91 ${updationData.mobile.mobile}`}
            />
          </Card>
        )}

        {updationData.updateFor === "Aadhar Details" && (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Aadhar Details</Text>
            <DetailRow
              label="Aadhar Number"
              value={updationData.aadhaar.aadhaar}
            />
            <DetailRow
              label="Name as per Aadhar"
              value={updationData.aadhaar.nameAsPerAadhaar}
            />
            <DetailRow label="DOB" value={updationData.aadhaar.dob} />
            <DetailRow label="Address" value={updationData.aadhaar.address} />
          </Card>
        )}

        {updationData.updateFor === "Other Updates" && (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Other Update Description</Text>
            <Text style={styles.longText}>
              {updationData.other.description}
            </Text>
          </Card>
        )}

        {updationData.updateFor === "Bank Details" &&
          renderDocumentPreview(
            updationData.bankDocumentUri,
            updationData.bankDocumentFilename,
            "Bank Document",
          )}

        {updationData.updateFor === "Aadhar Details" &&
          renderDocumentPreview(
            updationData.aadhaar.frontUri,
            updationData.aadhaar.frontFilename,
            "Aadhar Front Photo",
          )}

        {updationData.updateFor === "Aadhar Details" &&
          renderDocumentPreview(
            updationData.aadhaar.backUri,
            updationData.aadhaar.backFilename,
            "Aadhar Back Photo",
          )}

        {updationData.updateFor === "Other Updates" &&
          updationData.other.documents.map((doc, idx) => (
            <View key={idx}>
              {doc.uri ? (
                renderDocumentPreview(doc.uri, doc.filename, `Other ${idx + 1}`)
              ) : (
                <Card style={styles.card}>
                  <Text style={styles.cardTitle}>{`Other ${idx + 1}`}</Text>
                  <View style={styles.emptyPreview}>
                    <Text style={styles.emptyPreviewText}>
                      - Not uploaded -
                    </Text>
                  </View>
                </Card>
              )}
            </View>
          ))}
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
  scrollContent: { flexGrow: 1, paddingBottom: spacing["2xl"] },
  header: { marginBottom: spacing.md },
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
  },
  longText: {
    fontSize: typography.fontSize.sm,
    color: colors.text,
    lineHeight: typography.lineHeight.sm,
    marginVertical: spacing.xs,
  },
  imagePreviewContainer: { alignItems: "center", marginTop: spacing.sm },
  imagePreview: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  pdfPreview: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
  },
  pdfText: {
    fontSize: typography.fontSize.md,
    color: colors.primary,
    fontWeight: typography.fontWeight.bold,
  },
  emptyPreview: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
  },
  emptyPreviewText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
  },
  filenameText: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    textAlign: "center",
  },
  footer: {
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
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