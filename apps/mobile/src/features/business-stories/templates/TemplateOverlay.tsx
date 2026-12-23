import { Text, View } from 'react-native';

import type { StoryOverlay } from '@/shared/api/templates.service';
import { t } from '@/shared/i18n';
import { formatNumber } from '@/shared/utils/formatNumber';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { TEMPLATE_COLORS } from './templates';

/**
 * Business Stories F4: a story's «قالب» over its picture: the tag, the
 * title on a band, and (when the template shows it) the linked listing's
 * price, live. Drawn from data (decision 9), so the picture stays clean.
 */
export default function TemplateOverlay({
  overlay,
  price,
}: {
  overlay: StoryOverlay;
  // The linked listing's price now; null hides the badge
  price?: number | null;
}) {
  const colors = TEMPLATE_COLORS[overlay.style] ?? TEMPLATE_COLORS.navy;
  const showPrice = overlay.showPrice && typeof price === 'number' && price > 0;
  return (
    <View testID="story-template-overlay" pointerEvents="none" className="gap-2 self-stretch">
      {overlay.tag ? (
        <View className="self-start rounded-full px-3 py-1" style={{ backgroundColor: colors.tag }}>
          <Text className="font-cairo-bold text-[13px]" style={{ color: colors.tagText }}>
            {overlay.tag}
          </Text>
        </View>
      ) : null}
      <View className="rounded-lg px-3 py-2" style={{ backgroundColor: colors.band }}>
        <Text style={TEXT_DIR} numberOfLines={2} className="font-cairo-bold text-[22px] leading-[32px] text-white">
          {overlay.title}
        </Text>
        {showPrice ? (
          <Text testID="story-template-price" style={TEXT_DIR} className="font-cairo-semibold text-[16px] text-[#F5D76E]">
            {t('common.amountKwd', { amount: formatNumber(price) })}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
