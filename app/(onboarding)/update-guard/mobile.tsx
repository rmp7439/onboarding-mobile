import { useState } from "react";
import { View, StyleSheet, ScrollView, Keyboard } from "react-native";
import { useRouter } from "expo-router";
import { Screen, Card, SectionTitle, Button, Input } from "../../../src/components";
import { colors, spacing } from "../../../src/theme";
import { lightImpact, warning } from "../../../src/utils/haptics";
import { useOnboarding } from "../../../src/context/OnboardingContext";
import { formatMobile } from "../../../src/utils/formatters";

export default function UpdateMobileScreen() {
  const router = useRouter();
  const { data, updateData } = useOnboarding();
  const updationData = data.updationData;

  const [mobile, setMobile] = useState(updationData.mobile.mobile);
  const [error, setError] = useState<string>("");

  const handleContinue = () => {
    Keyboard.dismiss();
    if (mobile.length !== 10) {
      setError("Must be 10 digits");
      warning();
      return;
    }

    lightImpact();
    updateData({
      updationData: {
        ...updationData,
        mobile: { mobile },
      }
    });
    router.push("./(onboarding)/update-guard/preview");
  };

  return (
    <Screen style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <SectionTitle title="Mobile Number" subtitle="Enter the new mobile number." style={styles.header} />
        <Card style={styles.card}>
          <Input
            label="New Mobile Number"
            value={mobile}
            error={error || undefined}
            onChangeText={(text) => {
              setMobile(formatMobile(text));
              setError("");
            }}
            keyboardType="number-pad"
            maxLength={10}
            returnKeyType="done"
          />
        </Card>
      </ScrollView>
      <View style={styles.footer}>
        <Button title="Back" variant="outline" onPress={() => router.back()} style={styles.halfBtn} />
        <Button title="Continue" onPress={handleContinue} style={styles.halfBtn} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: spacing.xl },
  header: { marginBottom: spacing.md },
  card: { padding: spacing.md, marginBottom: spacing.md },
  footer: { paddingVertical: spacing.md, flexDirection: "row", gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background },
  halfBtn: { flex: 1 },
});