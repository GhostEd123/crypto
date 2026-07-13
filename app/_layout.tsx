import { Stack } from 'expo-router';
import { Provider } from 'react-redux';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { store } from '../src/store';
import { usePushNotifications } from '../src/hooks/usePushNotifications';

function AppInner() {
  // Register for push notifications when user is authenticated
  usePushNotifications();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="signup-mobile" />
      <Stack.Screen name="verify-otp" />
      <Stack.Screen name="verify-2fa" />
      <Stack.Screen name="setup-2fa" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="success" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="menu" options={{ presentation: 'modal' }} />
      <Stack.Screen name="scan-qr" />
      <Stack.Screen name="referral" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}

export default function Layout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <Provider store={store}>
      <AppInner />
    </Provider>
    </GestureHandlerRootView>
  );
}
