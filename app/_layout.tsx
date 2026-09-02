import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { api } from "../src/api/apiClient";

Notifications.setNotificationHandler({
  handleNotification: async () =>
    ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }) as any,
});

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    const responseListener =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data;

        if (data && data.employeeId) {
          const employeeId = String(data.employeeId);

          // Clear app badge
          Notifications.setBadgeCountAsync(0);

          // Mark as read in the backend
          api.markNotificationsRead(employeeId).catch(console.error);

          // Navigate and use "as any" to bypass expo-router's strict typedRoutes check
          router.push(`/(onboarding)/profile?id=${employeeId}` as any);
        }
      });

    return () => {
      responseListener.remove();
    };
  }, [router]);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <StatusBar style="auto" />
    </>
  );
}