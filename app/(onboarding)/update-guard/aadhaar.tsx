import { currentIstYear } from "../../../src/utils/ist";
import { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Keyboard,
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
  DateInput,
} from "../../../src/components";
import { colors, spacing, typography, radius } from "../../../src/theme";
import { lightImpact, warning } from "../../../src/utils/haptics";
import { useOnboarding } from "../../../src/context/OnboardingContext";
import { useImagePickerAction } from "../../../src/hooks/useImagePickerAction";

export default function UpdateAadhaarScreen() {
  const router = useRouter();
  const { data, updateData } = useOnboarding();
  const updationData = data.updationData;
  const { openPicker, PickerComponent } = useImagePickerAction();

  const [aadhaar, setAadhaar] = useState(updationData.aadhaar.aadhaar);
  const [nameAsPerAadhaar, setNameAsPerAadhaar] = useState(
    updationData.aadhaar.nameAsPerAadhaar,
  );
  const [dob, setDob] = useState(updationData.aadhaar.dob);
  const [address, setAddress] = useState(updationData.aadhaar.address);
  const [frontUri, setFrontUri] = useState<string | null>(
    updationData.aadhaar.frontUri,
  );
  const [frontFilename, setFrontFilename] = useState<string | null>(
    updationData.aadhaar.frontFilename,
  );
  const [backUri, setBackUri] = useState<string | null>(
    updationData.aadhaar.backUri,
  );
  const [backFilename, setBackFilename] = useState<string | null>(
    updationData.aadhaar.backFilename,
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const currentYear = currentIstYear();

  const handleContinue = () => {
    Keyboard.dismiss();
    const newErrors: Record<string, string> = {};
    let isValid = true;

    if (!aadhaar.trim()) {
      newErrors.aadhaar = "Required";
      isValid = false;
    }
    if (!nameAsPerAadhaar.trim()) {
      newErrors.nameAsPerAadhaar = "Required";
      isValid = false;
    }
    if (!dob.trim()) {
      newErrors.dob = "Required";
      isValid = false;
    }
    if (!address.trim()) {
      newErrors.address = "Required";
      isValid = false;
    }
    if (!frontUri) {
      newErrors.front = "Aadhar Front Photo is required";
      isValid = false;
    }
    if (!backUri) {
      newErrors.back = "Aadhar Back Photo is required";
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
        aadhaar: {
          aadhaar,
          nameAsPerAadhaar,
          dob,
          address,
          frontUri,
          frontFilename,
          backUri,
          backFilename,
        },
      },
    });
    router.push("/(onboarding)/update-guard/preview");
  };

  const renderPreview = (
    uri: string | null,
    filename: string | null,
    label: string,
    errorKey: string,
    pickHandler: () => void,
  ) => {
    const isPdf = filename?.toLowerCase().endsWith(".pdf");
    return (
      <View style={styles.docSection}>
        <SectionTitle
          title={label}
          style={{ marginBottom: spacing.sm, marginTop: 0 }}
        />
        <Card style={styles.card}>
          {uri ? (
            <View style={styles.previewContainer}>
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
          ) : (
            <View style={styles.emptyPreview}>
              <Text style={styles.emptyPreviewText}>No document selected</Text>
            </View>
          )}
          {errors[errorKey] && (
            <Text style={styles.errorText}>{errors[errorKey]}</Text>
          )}
          <Button
            title={uri ? "Replace Document" : "Select Document"}
            variant={uri ? "outline" : "primary"}
            onPress={pickHandler}
          />
        </Card>
      </View>
    );
  };

  return (
    <Screen style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <SectionTitle
          title="Aadhar Details"
          subtitle="Enter the new Aadhar information."
          style={styles.header}
        />
        <Card style={styles.card}>
          <Input
            label="Aadhar Number"
            value={aadhaar}
            error={errors.aadhaar}
            onChangeText={(text) => {
              setAadhaar(text.replace(/\D/g, "").substring(0, 12));
              setErrors((p) => ({ ...p, aadhaar: "" }));
            }}
            keyboardType="number-pad"
            maxLength={12}
            returnKeyType="next"
          />
          <Input
            label="Name as per Aadhar"
            value={nameAsPerAadhaar}
            error={errors.nameAsPerAadhaar}
            onChangeText={(text) => {
              setNameAsPerAadhaar(text.toUpperCase());
              setErrors((p) => ({ ...p, nameAsPerAadhaar: "" }));
            }}
            autoCapitalize="characters"
            returnKeyType="next"
          />
          <DateInput
            label="DOB"
            value={dob}
            error={errors.dob}
            onChange={(val) => {
              setDob(val);
              setErrors((p) => ({ ...p, dob: "" }));
            }}
            minYear={1947}
            maxYear={currentYear}
          />
          <Input
            label="Address"
            value={address}
            error={errors.address}
            onChangeText={(text) => {
              setAddress(text);
              setErrors((p) => ({ ...p, address: "" }));
            }}
            multiline
            autoCapitalize="words"
          />
        </Card>

        {renderPreview(
          frontUri,
          frontFilename,
          "Aadhar Front Photo",
          "front",
          () =>
            openPicker("document", (uri, name) => {
              setFrontUri(uri);
              setFrontFilename(name);
              setErrors((p) => ({ ...p, front: "" }));
            }),
        )}
        {renderPreview(backUri, backFilename, "Aadhar Back Photo", "back", () =>
          openPicker("document", (uri, name) => {
            setBackUri(uri);
            setBackFilename(name);
            setErrors((p) => ({ ...p, back: "" }));
          }),
        )}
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
  docSection: { marginTop: spacing.md },
  card: { padding: spacing.md, marginBottom: spacing.md },
  previewContainer: { alignItems: "center", marginBottom: spacing.md },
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