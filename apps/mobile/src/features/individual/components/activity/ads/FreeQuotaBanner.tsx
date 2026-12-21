import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface FreeQuotaBannerProps {
  freeAdsRemaining: number;
  onPressAction: () => void;
}

export default function FreeQuotaBanner({
  freeAdsRemaining,
  onPressAction,
}: FreeQuotaBannerProps) {
  const hasFreeAds = freeAdsRemaining > 0;

  return (
    <View className="mb-6">
      {/* Only while a free ad is left: at 0 just the buy button stays */}
      {hasFreeAds && (
        <View className="mb-10 flex-row items-center justify-between rounded-lg bg-[#F8FAFC] p-4">
          <Text className="relative -top-3 mr-4 text-3xl">🎉</Text>
          <View className="flex-1">
            <Text
              className="font-cairo-semibold text-[14px] text-[#15304D]"
              style={TEXT_DIR}
            >
              {t('more.balance.promoTitle')}
            </Text>
            <Text
              className="font-cairo text-[12px] leading-5 text-[#6B6A6A]"
              style={TEXT_DIR}
            >
              {t('activity.ads.freeQuota', { count: freeAdsRemaining })}
            </Text>
          </View>
        </View>
      )}

      {/* Action Button */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPressAction}
        className="h-[50px] w-full items-center justify-center rounded-full bg-[#15304D]"
      >
        <Text className="font-cairo-semibold text-[14px] leading-[24px] text-white">
          {hasFreeAds ? t('more.balance.promoCta') : t('activity.ads.buyPlan')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
