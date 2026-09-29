import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Constants from "expo-constants";
import { useEffect } from "react";
import { api } from "../src/api/apiClient";

const isExpoGo = Constants.appOwnership === 'expo';

if (!isExpoGo) {
  import("expo-notifications").then((Notifications) => {
    Notifications.setNotificationHandler({
      handleNotification: async () =>
        ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }) as any,
    });
  }).catch(console.error);
}

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    if (isExpoGo) return;

    let isMounted = true;
    let responseListener: any = null;

    import("expo-notifications").then((Notifications) => {
      if (!isMounted) return;
      responseListener = Notifications.addNotificationResponseReceivedListener((response: any) => {
        const data = response.notification.request.content.data;

        if (data && data.employeeId) {
          const employeeId = String(data.employeeId);
          Notifications.setBadgeCountAsync(0);
          api.markNotificationsRead(employeeId).catch(console.error);
          router.push(`/(onboarding)/profile?id=${employeeId}` as any);
        }
      });
    }).catch(console.error);

    return () => {
      isMounted = false;
      if (responseListener) {
        responseListener.remove();
      }
    };
  }, [router]);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <StatusBar style="auto" />
    </>
  );
}