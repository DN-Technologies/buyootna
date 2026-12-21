import { Stack } from 'expo-router';

/**
 * «مقدم خدمة فردي» (behind the individual-providers flag): its home, which
 * shows where its application stands, and the sign-up form.
 */
export default function ProviderLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="provider-home" />
      <Stack.Screen name="provider-signup" />
    </Stack>
  );
}
