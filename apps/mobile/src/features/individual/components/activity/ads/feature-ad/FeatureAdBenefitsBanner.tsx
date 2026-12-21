import { Text, View } from 'react-native';

import { FeatureIcon } from '@/assets/icons/activity';
import { SafeLinearGradient as LinearGradient } from '@/shared/components/ui/SafeLinearGradient';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

// What featuring an ad gets you
export default function FeatureAdBenefitsBanner() {
  return (
    <LinearGradient
      colors={['#FF8D28', '#FACC15']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={{
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
      }}
    >
      <View className="flex-row items-start gap-3">
        <View className="pt-1">
          <FeatureIcon size={24} color="#000000" />
        </View>
        <View className="flex-1 justify-center py-1">
          <Text
            className="font-cairo-semibold text-[14px] leading-[1.5] tracking-[0.28px] text-[#111111] w-full"
            style={TEXT_DIR}
          >
            {t('activity.feature.benefitsTitle')}
          </Text>
          <Text
            className="font-cairo-medium text-[12px] leading-[18px] text-[#111111] w-full"
            style={TEXT_DIR}
          >
            <Text className="leading-[1.2]">{t('activity.feature.top')} </Text>
            <Text className="font-cairo-bold leading-[1.2]">• </Text>
            <Text className="leading-[1.2]">{t('activity.feature.home')} </Text>
            <Text className="font-cairo-bold leading-[1.2]">• </Text>
            <Text className="leading-[1.2]">{t('activity.feature.badge')} </Text>
            <Text className="font-cairo-bold leading-[1.2]">• </Text>
            <Text className="leading-[1.2]">{t('activity.feature.views')}</Text>
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
}
