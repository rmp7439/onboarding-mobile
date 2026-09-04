import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export async function registerForPushNotificationsAsync() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#007AFF',
      });
    }

    if (Device.isDevice) {
      console.log("[Push] Starting registration");
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      console.log(`[Push] Permission status: ${finalStatus}`);
      
      if (finalStatus !== 'granted') {
        return null;
      }

      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? "42d3a85d-bb43-4d45-9f12-7416e5dcf6d5";
      const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
      console.log("[Push] Expo token generated: YES");
      
      return tokenData.data;
    } else {
      console.log("[Push] Not a physical device. Registration skipped.");
      return null;
    }
  } catch (error: any) {
    console.error("[Push] Token generation failed. Missing google-services.json?", error.message || error);
    throw error;
  }
}