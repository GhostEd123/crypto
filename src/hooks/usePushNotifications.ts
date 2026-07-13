import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { useSelector } from "react-redux";
import { useRegisterDeviceMutation } from "../features/auth/auth_services/user_services";
import type { RootState } from "../store";

// Configure how notifications are presented when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldFlashScreen: false,
  }),
});

async function getExpoPushToken(): Promise<string | null> {
  // Must be a physical device
  if (!Device.isDevice) {
    console.log("[Push] Must use physical device for push notifications");
    return null;
  }

  // Check / request permissions
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("[Push] Permission not granted");
    return null;
  }

  // Get the Expo push token
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId,
    });
    console.log("[Push] Expo push token:", tokenData.data);
    return tokenData.data;
  } catch (error) {
    console.error("[Push] Error getting push token:", error);
    return null;
  }
}

/**
 * Hook that manages push notification registration.
 * - Requests permissions and obtains the Expo push token.
 * - Registers the device with the backend when the user is authenticated.
 * - Sets up listeners for incoming notifications.
 */
export function usePushNotifications() {
  const token = useSelector((state: RootState) => state.auth.token);
  const [registerDevice] = useRegisterDeviceMutation();
  const notificationListener = useRef<Notifications.EventSubscription | null>(
    null,
  );
  const responseListener = useRef<Notifications.EventSubscription | null>(null);
  const hasRegistered = useRef(false);

  useEffect(() => {
    if (!token) {
      // User is not authenticated, skip registration
      hasRegistered.current = false;
      return;
    }

    // Don't re-register if we already did in this session
    if (hasRegistered.current) return;

    const register = async () => {
      const expoPushToken = await getExpoPushToken();
      if (!expoPushToken) return;

      try {
        await registerDevice({
          expoPushToken,
          platform: Platform.OS as "ios" | "android",
        }).unwrap();
        hasRegistered.current = true;
        console.log("[Push] Device registered successfully");
      } catch (error) {
        console.error("[Push] Failed to register device:", error);
      }
    };

    register();

    // Set up notification listeners
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        console.log(
          "[Push] Notification received:",
          notification.request.content,
        );
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data;
        console.log("[Push] Notification tapped, data:", data);
        // Handle navigation based on notification data here
      });

    // Configure Android notification channel
    if (Platform.OS === "android") {
      Notifications.setNotificationChannelAsync("default", {
        name: "Default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#60d3a5",
      });
    }

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [token]);

  return null;
}
