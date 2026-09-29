import { useState, useRef, useEffect } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  Keyboard,
  ActivityIndicator,
  Text,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Screen,
  Card,
  SectionTitle,
  Button,
  Input,
  SearchableDropdown,
} from "../../../src/components";
import { colors, spacing, typography, radius } from "../../../src/theme";
import { lightImpact, warning } from "../../../src/utils/haptics";
import { useOnboarding } from "../../../src/context/OnboardingContext";
import { api } from "../../../src/api/apiClient";
import { useImagePickerAction } from "../../../src/hooks/useImagePickerAction";

export default function UpdateBankDetailsScreen() {
  const router = useRouter();
  const { data, updateData } = useOnboarding();
  const updationData = data.updationData;
  const { openPicker, PickerComponent } = useImagePickerAction();

  const accNumRef = useRef<TextInput>(null);
  const ifscRef = useRef<TextInput>(null);
  const micrRef = useRef<TextInput>(null);

  const [formData, setFormData] = useState({
    accountHolderName: updationData.bank.accountHolderName,
    bankName: updationData.bank.bankName,
    accountNumber: updationData.bank.accountNumber,
    ifscCode: updationData.bank.ifsc,
    micrCode: updationData.bank.micr,
  });

  const [documentUri, setDocumentUri] = useState<string | null>(
    updationData.bankDocumentUri,
  );
  const [documentFilename, setDocumentFilename] = useState<string | null>(
    updationData.bankDocumentFilename,
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banks, setBanks] = useState<{ label: string; value: string }[]>([]);
  const [loadingBanks, setLoadingBanks] = useState(true);

  // Exact same bank retrieval logic as normal employee onboarding
  useEffect(() => {
    let isActive = true;
    api
      .getBanks()
      .then((res: any[]) => {
        if (isActive) {
          const uniqueBanks = [
            ...new Set(res.map((b) => b.name.toUpperCase())),
          ].sort((a, b) => a.localeCompare(b));
          setBanks(uniqueBanks.map((name) => ({ label: name, value: name })));
          setLoadingBanks(false);
        }
      })
      .catch((err) => {
        console.error(err);
        if (isActive) setLoadingBanks(false);
      });
    return () => {
      isActive = false;
    };
  }, []);

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleSelectDocument = () => {
    openPicker("document", (uri, filename) => {
      setDocumentUri(uri);
      setDocumentFilename(filename);
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.document;
        return newErrors;
      });
    });
  };

  const handleContinue = () => {
    Keyboard.dismiss();
    const newErrors: Record<string, string> = {};
    let isValid = true;

    if (!formData.accountHolderName.trim()) {
      newErrors.accountHolderName = "Required";
      isValid = false;
    }
    if (!formData.bankName.trim()) {
      newErrors.bankName = "Required";
      isValid = false;
    }
    if (!formData.accountNumber.trim()) {
      newErrors.accountNumber = "Required";
      isValid = false;
    }
    if (!formData.ifscCode.trim()) {
      newErrors.ifscCode = "Required";
      isValid = false;
    }
    if (!documentUri) {
      newErrors.document = "Bank document is required";
      isValid = false;
    }

    if (!isValid) {
      setErrors(newErrors);
      warning();
      return;
    }

    lightImpact();

    updateData({
      updationData: {
        ...updationData,
        bank: {
          accountHolderName: formData.accountHolderName,
          bankName: formData.bankName,
          accountNumber: formData.accountNumber,
          ifsc: formData.ifscCode,
          micr: formData.micrCode,
        },
        bankDocumentUri: documentUri,
        bankDocumentFilename: documentFilename,
      },
    });

    router.push("/(onboarding)/update-guard/preview");
  };

  const isPdf = documentFilename?.toLowerCase().endsWith(".pdf");

  return (
    <Screen style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <SectionTitle
          title="Bank Details"
          subtitle="Enter the new bank account details."
          style={styles.header}
        />

        <Card style={styles.card}>
          <Input
            label="Account Holder Name"
            value={formData.accountHolderName}
            error={errors.accountHolderName}
            onChangeText={(text) => updateField("accountHolderName", text)}
            autoCapitalize="characters"
            returnKeyType="done"
          />

          {loadingBanks ? (
            <ActivityIndicator
              size="small"
              color={colors.primary}
              style={{ alignSelf: "flex-start", marginBottom: spacing.md }}
            />
          ) : (
            <SearchableDropdown
              label="Bank Name"
              placeholder="Select Bank"
              value={formData.bankName}
              error={errors.bankName}
              options={banks}
              onSelect={(val) => updateField("bankName", val)}
            />
          )}

          <Input
            ref={accNumRef}
            label="Account Number"
            value={formData.accountNumber}
            error={errors.accountNumber}
            onChangeText={(text) =>
              updateField("accountNumber", text.replace(/\D/g, "").slice(0, 16))
            }
            keyboardType="number-pad"
            maxLength={16}
            returnKeyType="next"
            onSubmitEditing={() => ifscRef.current?.focus()}
            submitBehavior="submit"
          />

          <Input
            ref={ifscRef}
            label="IFSC Code"
            value={formData.ifscCode}
            error={errors.ifscCode}
            onChangeText={(text) => updateField("ifscCode", text.toUpperCase())}
            autoCapitalize="characters"
            returnKeyType="next"
            onSubmitEditing={() => micrRef.current?.focus()}
            submitBehavior="submit"
          />

          <Input
            ref={micrRef}
            label="MICR Code (Optional)"
            value={formData.micrCode}
            error={errors.micrCode}
            onChangeText={(text) => updateField("micrCode", text)}
            returnKeyType="done"
          />
        </Card>

        <SectionTitle
          title="Bank Document"
          subtitle="Upload a clear photo of the passbook or cheque"
          style={styles.headerMargin}
        />
        <Card style={styles.card}>
          {documentUri ? (
            <View style={styles.previewContainer}>
              {isPdf ? (
                <View style={styles.pdfPreview}>
                  <Text style={styles.pdfText}>📄 PDF Document Selected</Text>
                </View>
              ) : (
                <Image
                  source={{ uri: documentUri }}
                  style={styles.imagePreview}
                  resizeMode="cover"
                />
              )}
              <Text style={styles.filenameText} numberOfLines={1}>
                {documentFilename}
              </Text>
            </View>
          ) : (
            <View style={styles.emptyPreview}>
              <Text style={styles.emptyPreviewText}>No document selected</Text>
            </View>
          )}

          {errors.document && (
            <Text style={styles.errorText}>{errors.document}</Text>
          )}

          <Button
            title={documentUri ? "Replace Document" : "Select Document"}
            variant={documentUri ? "outline" : "primary"}
            onPress={handleSelectDocument}
            style={styles.uploadBtn}
          />
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title="Back"
          variant="outline"
          onPress={() => router.back()}
          style={styles.halfBtn}
        />
        <Button
          title="Continue"
          onPress={handleContinue}
          style={styles.halfBtn}
        />
      </View>

      {PickerComponent}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: spacing.xl },
  header: { marginBottom: spacing.md },
  headerMargin: { marginTop: spacing.md, marginBottom: spacing.md },
  card: { padding: spacing.md, marginBottom: spacing.md },
  previewContainer: {
    alignItems: "center",
    marginBottom: spacing.md,
  },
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
    fontSize: typography.fontSize.lg,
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
    marginBottom: spacing.md,
  },
  emptyPreviewText: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.md,
  },
  filenameText: {
    marginTop: spacing.xs,
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    textAlign: "center",
  },
  errorText: {
    color: colors.error,
    fontSize: typography.fontSize.sm,
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  uploadBtn: { width: "100%" },
  footer: {
    paddingVertical: spacing.md,
    flexDirection: "row",
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  halfBtn: { flex: 1 },
});
