import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Buyootna Beta only (eas.json's beta profiles set EXPO_PUBLIC_APP_ENV=beta;
// production builds leave it unset): an orange line under the status bar and
// a small «BETA» tag, on every screen, so a tester always knows they're on
// the development server and never mistakes it for the real app. It never
// takes touches.
export const IS_BETA_APP = process.env.EXPO_PUBLIC_APP_ENV === 'beta';
export const BETA_COLOR = '#E8590C';

export default function BetaBadge() {
  const insets = useSafeAreaInsets();
  if (!IS_BETA_APP) return null;
  return (
    <View
      testID="beta-badge"
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 9999 }}
    >
      <View style={{ height: Math.max(insets.top, 0) + 2, borderBottomWidth: 2, borderBottomColor: BETA_COLOR }} />
      <View
        style={{
          position: 'absolute',
          top: insets.top + 2,
          left: 8,
          backgroundColor: BETA_COLOR,
          borderBottomLeftRadius: 6,
          borderBottomRightRadius: 6,
          paddingHorizontal: 8,
          paddingVertical: 1,
        }}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 }}>
          BETA
        </Text>
      </View>
    </View>
  );
}
