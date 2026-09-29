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
} from "../../../src/components";
import { colors, spacing, typography, radius } from "../../../src/theme";
import { lightImpact, warning } from "../../../src/utils/haptics";
import { useOnboarding } from "../../../src/context/OnboardingContext";
import { useImagePickerAction } from "../../../src/hooks/useImagePickerAction";

export default function UpdateOtherScreen() {
  const router = useRouter();
  const { data, updateData } = useOnboarding();
  const updationData = data.updationData;
  const { openPicker, PickerComponent } = useImagePickerAction();

  const [description, setDescription] = useState(
    updationData.other.description,
  );
  const [documentUri, setDocumentUri] = useState<string | null>(
    updationData.other.documentUri,
  );
  const [documentFilename, setDocumentFilename] = useState<string | null>(
    updationData.other.documentFilename,
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleContinue = () => {
    Keyboard.dismiss();
    const newErrors: Record<string, string> = {};
    let isValid = true;

    if (!description.trim()) {
      newErrors.description = "Required";
      isValid = false;
    }
    if (!documentUri) {
      newErrors.document = "Other Document is required";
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
        other: { description, documentUri, documentFilename },
      },
    });
    router.push("./(onboarding)/update-guard/preview");
  };

  const isPdf = documentFilename?.toLowerCase().endsWith(".pdf");

  return (
    <Screen style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <SectionTitle
          title="Other Updates"
          subtitle="Provide details for this update."
          style={styles.header}
        />
        <Card style={styles.card}>
          <Input
            label="Other Update"
            value={description}
            error={errors.description}
            onChangeText={(text) => {
              setDescription(text);
              setErrors((p) => ({ ...p, description: "" }));
            }}
            multiline
            autoCapitalize="sentences"
          />
        </Card>

        <SectionTitle title="Other Document" style={styles.headerMargin} />
        <Card style={styles.card}>
          {documentUri ? (
            <View style={styles.previewContainer}>
              {isPdf ? (
                <View style={styles.pdfPreview}>
                  <Text style={styles.pdfText}>📄 PDF Document</Text>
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
            onPress={() =>
              openPicker("document", (uri, name) => {
                setDocumentUri(uri);
                setDocumentFilename(name);
                setErrors((p) => ({ ...p, document: "" }));
              })
            }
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