import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { api } from "./api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerPushDevice(channelLabel: string) {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync("scout", {
      name: "Scout", importance: Notifications.AndroidImportance.DEFAULT,
    });
    await Notifications.setNotificationChannelAsync("scout-announcements", {
      name: channelLabel, importance: Notifications.AndroidImportance.HIGH, sound: "default",
    });
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return;
    const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
    const token = projectId
      ? (await Notifications.getExpoPushTokenAsync({ projectId })).data
      : `fcm:${(await Notifications.getDevicePushTokenAsync()).data}`;
    await api("/v1/me/push-device", { method: "PUT", body: { token } });
  } catch {
    // Builds without Firebase and devices without permission can still use the inbox.
  }
}
