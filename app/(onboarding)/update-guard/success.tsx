import { View, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Screen, Card, Button } from "../../../src/components";
import { colors, spacing, typography, radius } from "../../../src/theme";
import { useOnboarding } from "../../../src/context/OnboardingContext";
import { lightImpact } from "../../../src/utils/haptics";

export default function UpdateSuccessScreen() {
  const router = useRouter();
  const { resetData } = useOnboarding();

  const handleAnother = () => {
    lightImpact();
    resetData();
    router.replace("./(onboarding)/update-guard");
  };

  const handleDashboard = () => {
    lightImpact();
    resetData();
    router.replace("/(onboarding)/home");
  };

  return (
    <Screen style={styles.container} safeAreaEdges={["top", "bottom"]}>
      <View style={styles.content}>
        <View style={styles.illustrationContainer}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>✓</Text>
          </View>
        </View>
        <Text style={styles.title}>Update submitted successfully.</Text>
      </View>
      <View style={styles.footer}>
        <Button
          title="Submit Another Update"
          onPress={handleAnother}
          style={styles.button}
        />
        <Button
          title="Go To Dashboard"
          variant="outline"
          onPress={handleDashboard}
          style={styles.button}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.md,
  },
  illustrationContainer: { marginBottom: spacing["3xl"], alignItems: "center" },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: radius.full,
    backgroundColor: colors.success,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.success,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  iconText: {
    color: colors.white,
    fontSize: typography.fontSize["3xl"] * 1.5,
    fontWeight: typography.fontWeight.bold,
  },
  title: {
    fontSize: typography.fontSize["2xl"],
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  footer: { paddingVertical: spacing.md, gap: spacing.md },
  button: { width: "100%" },
});
