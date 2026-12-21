import { Image } from 'expo-image';
import { Text, TouchableOpacity } from 'react-native';

import { t } from '@/shared/i18n';

const PLUS = require('@/assets/icons/map/plus.svg');

/**
 * «إضافة» at the bottom left (Figma 5210:104348): opens the same choices as
 * the tab bar's «+» (إضافة إعلان / إضافة تنبيه / تقديم عرض سعر, 221:17091).
 */
export default function AddPropertyFAB({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity
      testID="map-add"
      accessibilityRole="button"
      activeOpacity={0.9}
      onPress={onPress}
      className="absolute bottom-[50px] right-4 z-10 h-[44px] w-[100px] flex-row items-center justify-center rounded-full bg-[#15304D]"
      style={{
        gap: 8,
        shadowColor: '#212529',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 5,
      }}
    >
      <Text className="font-cairo text-[14px] leading-[22px] text-white">{t('activity.add')}</Text>
      <Image source={PLUS} style={{ width: 16, height: 16 }} tintColor="#FFFFFF" />
    </TouchableOpacity>
  );
}
