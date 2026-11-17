import { Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useGuestRedirect } from '@/shared/hooks/auth/useGuestRedirect';

export default function AddListingLayout() {
  // A guest goes to «اختيار نوع الحساب», only while this form is in front
  const signedIn = useGuestRedirect();

  if (!signedIn) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#15304D" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="preview" />
    </Stack>
  );
}
