import { Image } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

/**
 * «ابدأ بنشر أول عقار» / «ابدأ بإضافة خدماتك العقارية» (Figma 11120:178533,
 * 11120:180050): what «ادارة الاعلانات» and «ادارة الخدمات» show before
 * there is anything to manage.
 */
export default function ManageEmptyState({
  icon,
  title,
  text,
  action,
  onAction,
  hint,
  testID,
  narrow = false,
}: {
  icon: number;
  title: string;
  text: string;
  action: string;
  onAction: () => void;
  hint: string;
  testID: string;
  // The text on 301 rather than the full width
  narrow?: boolean;
}) {
  return (
    <View
      testID={testID}
      className="flex-1 items-center justify-center gap-4 px-5 pb-24"
    >
      <View className={`items-center gap-3 ${narrow ? 'w-[301px]' : 'w-full'}`}>
        <Image source={icon} style={{ width: 112, height: 77 }} />
        <View className="w-full items-center gap-2">
          <Text
            className="text-center font-cairo-bold text-[16px] text-[#111111]"
            style={{ writingDirection: 'rtl' }}
          >
            {title}
          </Text>
          <Text
            className="text-center font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] text-[#6B6A6A]"
            style={{ writingDirection: 'rtl' }}
          >
            {text}
          </Text>
        </View>
      </View>
      <View className="w-full gap-3">
        <TouchableOpacity
          testID={`${testID}-action`}
          accessibilityRole="button"
          activeOpacity={0.8}
          onPress={onAction}
          className="h-11 w-full items-center justify-center rounded-[24px] bg-[#15304D] px-5"
        >
          <Text className="font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] text-white">
            {action}
          </Text>
        </TouchableOpacity>
        <Text
          className="text-center font-cairo-medium text-[12px] leading-[18px] text-[#A0A0A0]"
          style={{ writingDirection: 'rtl' }}
        >
          {hint}
        </Text>
      </View>
    </View>
  );
}
