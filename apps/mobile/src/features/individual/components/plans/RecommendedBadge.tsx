import { Text, View } from 'react-native';

import { SafeLinearGradient as LinearGradient } from '@/shared/components/ui/SafeLinearGradient';
import { t } from '@/shared/i18n';

export default function RecommendedBadge() {
  return (
    <View className="absolute -top-[14px] left-0 right-0 items-center">
      <LinearGradient
        colors={['#FF8D28', '#FACC15']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{
          borderRadius: 22,
          paddingHorizontal: 16,
          paddingVertical: 5,
          height: 28,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Text className="font-cairo-semibold leading-[18px] text-xs text-[#111111]">
          {t('plans.recommended')}
        </Text>
      </LinearGradient>
    </View>
  );
}
