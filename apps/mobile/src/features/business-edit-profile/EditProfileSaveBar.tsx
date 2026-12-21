import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/shared/i18n';

/**
 * «حفظ التغييرات» at the bottom (Figma 11312:199294): the button in a white
 * pill; greyed (#9FADBE) until something changed.
 */
export default function EditProfileSaveBar({
  enabled,
  isSubmitting,
  onPress,
}: {
  enabled: boolean;
  isSubmitting: boolean;
  onPress: () => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const active = enabled && !isSubmitting;
  return (
    <View
      className="items-center bg-[#F8F8F8] px-4 pt-2"
      style={{ paddingBottom: Math.max(bottom, 8) }}
    >
      <View className="w-full rounded-[44px] border-[1.4px] border-[#ECECEC] bg-white p-3">
        <TouchableOpacity
          testID="save-button"
          accessibilityRole="button"
          accessibilityState={{ disabled: !active }}
          activeOpacity={active ? 0.7 : 1}
          disabled={!active}
          onPress={onPress}
          className={`h-12 w-full flex-row items-center justify-center rounded-[24px] px-5 ${
            active ? 'bg-[#15304D]' : 'bg-[#9FADBE]'
          }`}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text
              className={`text-[14px] leading-[21px] text-white ${
                active
                  ? 'font-cairo-semibold tracking-[0.28px]'
                  : 'font-cairo-bold'
              }`}
            >
              {t('officeApp.saveChanges')}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
