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
      console.log("CHECKING NOTIFICATION PERMISSION");
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        console.log("REQUESTING NOTIFICATION PERMISSION");
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      console.log(`NOTIFICATION PERMISSION RESULT: ${finalStatus}`);
      
      if (finalStatus !== 'granted') {
        return null;
      }

      console.log("REQUESTING EXPO PUSH TOKEN");
      const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? "42d3a85d-bb43-4d45-9f12-7416e5dcf6d5";
      const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
      console.log("EXPO PUSH TOKEN GENERATED");
      
      return tokenData.data;
    } else {
      console.log("Not a physical device (Device.isDevice evaluated to false).");
      return null;
    }
  } catch (error: any) {
    console.error("Error in registerForPushNotificationsAsync:", error.message || error);
    throw error; // Re-throw so the caller in otp.tsx can catch and log it
  }
}