import { Text, View } from 'react-native';

import { STORY_GLASS } from '@/features/stories/components/composer/storyGlass';

import type { InvestmentFigures } from './investment';
import { INVESTMENT_TEXT } from './strings';

function Row({ label, value, testID }: { label: string; value: string; testID: string }) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text className="text-left font-cairo text-[13px] leading-[20px] text-white/85">
        {label}
        <Text className="font-cairo-semibold text-[11px] text-[#E8D3A8]">
          {` · ${INVESTMENT_TEXT.estimate}`}
        </Text>
      </Text>
      <Text
        testID={testID}
        className="font-cairo-bold text-[15px] leading-[22px] text-white"
        style={{ writingDirection: 'ltr' }}
      >
        {value}
      </Text>
    </View>
  );
}

/**
 * Business Stories B8: a «فرصة استثمارية» story's figures over the
 * listing card. The price is the card's own; the expected rent and the
 * yield (worked out by the server from both) are always marked «تقديري»,
 * with the disclaimer under them. No price, no yield: the rent only.
 */
export default function InvestmentFiguresPanel({ figures }: { figures: InvestmentFigures }) {
  return (
    <View testID="story-investment" className="gap-1 rounded-2xl px-3 py-2" style={STORY_GLASS}>
      <Text className="text-left font-cairo-bold text-[14px] leading-[22px] text-[#E8D3A8]">
        {INVESTMENT_TEXT.title}
      </Text>
      <Row
        testID="story-investment-rent"
        label={INVESTMENT_TEXT.annualRent}
        value={INVESTMENT_TEXT.amount(figures.annualRent)}
      />
      {figures.yieldPct !== null && (
        <Row
          testID="story-investment-yield"
          label={INVESTMENT_TEXT.yield}
          value={INVESTMENT_TEXT.percent(figures.yieldPct)}
        />
      )}
      <Text
        testID="story-investment-disclaimer"
        className="text-left font-cairo text-[11px] leading-[18px] text-white/70"
      >
        {INVESTMENT_TEXT.disclaimer}
      </Text>
    </View>
  );
}
