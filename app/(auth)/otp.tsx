import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Screen, Card, SectionTitle, Button, Input } from "../../src/components";
import { colors, spacing, typography } from "../../src/theme";
import { api } from "../../src/api/apiClient";
import { Session } from "../../src/utils/Session";
import { lightImpact, success, error as errorHaptic } from "../../src/utils/haptics";
import { registerForPushNotificationsAsync } from "../../src/services/PushNotificationService";
import { Platform } from 'react-native';

export default function PasswordScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams<{ userId: string }>();

  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isCorrect = password.length >= 6;

  const handleVerify = async () => {
    if (!isCorrect || isLoading) return;

    lightImpact();
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const data = await api.userLogin(userId, password);
      console.log("LOGIN SUCCESS");

      await Session.saveEmployeeSession({
        employeeId: data.user.id,
        userId: data.user.userId,
        token: data.token,
      });
      console.log("SESSION SAVED");

      try {
        console.log("STARTING PUSH REGISTRATION");
        const pushToken = await registerForPushNotificationsAsync();
        
        if (pushToken) {
          console.log("REGISTERING PUSH TOKEN WITH BACKEND");
          await api.registerPushToken(pushToken, Platform.OS);
          console.log("PUSH TOKEN REGISTERED");
        } else {
          console.log("PUSH TOKEN REGISTRATION SKIPPED: Token returned null.");
        }
      } catch (e: any) {
        console.error("Push token registration failed:", e.message || e);
      }

      success();
      router.replace("/(onboarding)/home");
    } catch (err: unknown) {
      errorHaptic();
      setErrorMsg("Invalid User ID or password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Screen style={styles.container}>
      <View style={styles.content}>
        <SectionTitle title="Enter Password" style={styles.header} />
        <Card style={styles.card}>
          <Input
            label=""
            style={styles.customInput}
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Password"
            secureTextEntry
            placeholderTextColor={colors.textSecondary}
            returnKeyType="done"
            onSubmitEditing={handleVerify}
            editable={!isLoading}
            error={errorMsg || undefined}
          />
        </Card>
      </View>
      <View style={styles.footer}>
        <Button
          title="Sign In"
          onPress={handleVerify}
          disabled={!isCorrect || isLoading}
          loading={isLoading}
          style={styles.button}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
  header: { marginVertical: spacing.xl },
  card: { padding: spacing.md },
  customInput: { paddingVertical: spacing.md, fontSize: typography.fontSize.lg },
  footer: { paddingVertical: spacing.md, marginTop: spacing.md },
  button: { width: "100%" },
});