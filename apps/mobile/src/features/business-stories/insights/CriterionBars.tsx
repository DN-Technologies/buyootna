import { Text, View } from 'react-native';

import { CRITERION_LABEL } from '@/features/business-stories/matching/strings';
import type { CriterionCount } from '@/shared/api/matchingInsights.service';
import { t } from '@/shared/i18n';

import { INSIGHTS_TEXT } from './strings';

const LABEL: Record<CriterionCount['key'], string> = {
  ...CRITERION_LABEL,
  startDate: t('bstories.insights.startDate'),
};

/** One bar per criterion: of those who asked for it, how many the ad meets. */
export default function CriterionBars({ criteria }: { criteria: CriterionCount[] }) {
  return (
    <View className="gap-2">
      <Text className="text-left font-cairo-semibold text-[13px] text-[#111111]">
        {INSIGHTS_TEXT.byCriterion}
      </Text>
      {criteria.map((c) => (
        <View key={c.key} testID={`criterion-${c.key}`} className="gap-1">
          <View className="flex-row items-center justify-between">
            <Text className="text-left font-cairo text-[12px] text-[#6B6A6A]">{LABEL[c.key]}</Text>
            <Text className="font-cairo-semibold text-[12px] text-[#15304D]">
              {INSIGHTS_TEXT.ofStated(c.met, c.stated)}
            </Text>
          </View>
          {/* Under RTL the fill starts on the right */}
          <View className="h-1.5 flex-row overflow-hidden rounded-full bg-[#F1F5F9]">
            <View
              className="h-full rounded-full bg-[#C5A36D]"
              style={{ width: `${c.stated ? (c.met / c.stated) * 100 : 0}%` }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}
