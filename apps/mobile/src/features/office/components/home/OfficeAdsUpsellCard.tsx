import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import { AdFreeIcon } from '@/assets/icons/office-home';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface OfficeAdsUpsellCardProps {
  // buy: no package and no free ad left (Figma 4494:141157);
  // start: can publish but has no ads yet (Figma 4494:140906)
  variant: 'buy' | 'start';
  onPress: () => void;
}

const COPY = {
  buy: {
    body: t('officeApp.home.upsellBody'),
    cta: t('officeApp.home.buyPlan'),
  },
  start: {
    body: t('officeApp.home.firstBody'),
    cta: t('officeApp.home.firstCta'),
  },
};

const PERKS = [
  t('officeApp.home.perk1'),
  t('officeApp.home.perk2'),
  t('officeApp.home.perk3'),
];

// اعلانات المكتب when the office has no ads to show
export default function OfficeAdsUpsellCard({
  variant,
  onPress,
}: OfficeAdsUpsellCardProps) {
  const copy = COPY[variant];

  return (
    <View className="gap-4 rounded-[8px] bg-[#15304D] p-4">
      {/* RTL: the gold icon (first) on the right, the copy beside it */}
      <View className="flex-row items-start gap-3">
        <View className="pt-1.5">
          <View className="h-8 w-8 items-center justify-center rounded-full bg-[#FFB400]">
            <AdFreeIcon />
          </View>
        </View>
        <View className="flex-1 items-start">
          <Text
            className="font-cairo-bold text-[16px] text-white"
            style={TEXT_DIR}
          >
            {t('officeApp.home.upsellTitle')}
          </Text>
          <Text
            className="w-full font-cairo-medium text-[12px] leading-[17px] text-white"
            style={TEXT_DIR}
          >
            {copy.body}
          </Text>
        </View>
      </View>

      {variant === 'buy' && (
        <View className="gap-3">
          <View className="h-px w-full bg-white/40" />
          <View className="gap-2">
            {PERKS.map((perk) => (
              <View key={perk} className="flex-row items-center gap-2">
                <Feather name="check" size={16} color="#FFB400" />
                <Text
                  className="flex-1 font-cairo text-[14px] leading-[21px] text-white"
                  style={TEXT_DIR}
                >
                  {perk}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        className="h-10 w-full items-center justify-center rounded-[24px] bg-white"
        accessibilityRole="button"
        accessibilityLabel={copy.cta}
      >
        <Text
          className="font-cairo-semibold text-[14px] text-[#15304D]"
          style={TEXT_DIR}
        >
          {copy.cta}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
