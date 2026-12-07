import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

/** The floating white pill at the bottom holding the page's one button. */
export default function FormBar({
  testID,
  label,
  busy,
  disabled,
  onPress,
}: {
  testID: string;
  label: string;
  busy: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <View className="items-center px-4 pb-2 pt-3">
      <View
        className="w-full max-w-[343px] rounded-[44px] border-[#ECECEC] bg-white p-3"
        style={{ borderWidth: 1.4 }}
      >
        <TouchableOpacity
          testID={testID}
          accessibilityRole="button"
          accessibilityState={{ disabled: busy || disabled, busy }}
          disabled={busy || disabled}
          activeOpacity={0.8}
          onPress={onPress}
          className="h-12 items-center justify-center rounded-[24px] bg-[#15304D] px-2"
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text
              className="font-cairo-bold text-[14px] text-white"
              style={{ lineHeight: 22, letterSpacing: 0.28 }}
            >
              {label}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
