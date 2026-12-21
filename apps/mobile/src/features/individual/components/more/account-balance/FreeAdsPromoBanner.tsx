import { Image as ExpoImage } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { startNewAd } from '@/shared/navigation/newAdLauncher';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface FreeAdsPromoBannerProps {
  freeAdsRemaining: number;
}

export function FreeAdsPromoBanner({ freeAdsRemaining }: FreeAdsPromoBannerProps) {

  return (
    <View className="w-full rounded-[8px] border border-[#ECECEC] bg-white p-3">
      <View className="flex-row items-center justify-between">
        <View className="mr-3">
          <ExpoImage
            source={require('@/assets/icons/reviews/emojione_party-popper-icon.svg')}
            style={{ width: 32, height: 32 }}
            contentFit="contain"
          />
        </View>
        <View className="flex-1">
          <Text
            className="font-cairo-semibold text-[14px] text-[#15304D]"
            style={TEXT_DIR}
          >
            {t('more.balance.promoTitle')}
          </Text>
          <Text
            className="mt-1.5 font-cairo text-[13px] leading-5 text-[#6B6A6A]"
            style={TEXT_DIR}
          >
            {t('more.balance.promoBody', { count: freeAdsRemaining })}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => startNewAd()}
        className="mt-3"
      >
        <Text className="text-left font-cairo-bold text-[14px] text-[#15304D]">
          {t('more.balance.promoCta')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
