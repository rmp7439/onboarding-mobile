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
  const [documents, setDocuments] = useState(updationData.other.documents);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleContinue = () => {
    Keyboard.dismiss();
    const newErrors: Record<string, string> = {};
    let isValid = true;

    if (!description.trim()) {
      newErrors.description = "Required";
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
        other: { description, documents },
      },
    });
    router.push("/(onboarding)/update-guard/preview");
  };

  const handlePickDocument = (index: number) => {
    openPicker("document", (uri, name) => {
      setDocuments((prev) => {
        const updated = [...prev];
        updated[index] = { uri, filename: name };
        return updated;
      });
    });
  };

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
            label="Other Update Description"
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

        {[0, 1, 2, 3, 4].map((index) => {
          const doc = documents[index];
          const isPdf = doc.filename?.toLowerCase().endsWith(".pdf");
          return (
            <View key={index} style={styles.docSection}>
              <SectionTitle
                title={`Other ${index + 1}`}
                style={styles.headerMargin}
              />
              <Card style={styles.card}>
                {doc.uri ? (
                  <View style={styles.previewContainer}>
                    {isPdf ? (
                      <View style={styles.pdfPreview}>
                        <Text style={styles.pdfText}>📄 PDF Document</Text>
                      </View>
                    ) : (
                      <Image
                        source={{ uri: doc.uri }}
                        style={styles.imagePreview}
                        resizeMode="cover"
                      />
                    )}
                    <Text style={styles.filenameText} numberOfLines={1}>
                      {doc.filename}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.emptyPreview}>
                    <Text style={styles.emptyPreviewText}>
                      No document selected
                    </Text>
                  </View>
                )}
                <Button
                  title={doc.uri ? "Replace Document" : "Select Document"}
                  variant={doc.uri ? "outline" : "primary"}
                  onPress={() => handlePickDocument(index)}
                />
              </Card>
            </View>
          );
        })}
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
  headerMargin: { marginTop: spacing.md, marginBottom: spacing.sm },
  docSection: { marginTop: spacing.sm },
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