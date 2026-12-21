import { Text, View } from 'react-native';

import { listingSubject } from '@/features/business-stories/leads/LeadParts';
import type { ListingInsight } from '@/shared/api/matchingInsights.service';

import CriterionBars from './CriterionBars';
import { INSIGHTS_TEXT } from './strings';

function Tile({ label, value, testID }: { label: string; value: number; testID: string }) {
  return (
    <View className="flex-1 items-center gap-0.5 rounded-md bg-[#F5F7F9] py-2">
      <Text testID={testID} className="font-cairo-bold text-[17px] text-[#15304D]">
        {value}
      </Text>
      <Text numberOfLines={1} className="font-cairo text-[11px] text-[#6B6A6A]">
        {label}
      </Text>
    </View>
  );
}

/** One ad: who it suits now and on what, and what its matched stories brought. */
export default function ListingInsightCard({ item }: { item: ListingInsight }) {
  const id = item.listing?.id ?? 'deleted';
  const e = item.engagement;
  return (
    <View
      testID={`insight-${id}`}
      className="gap-3 rounded-md border-[0.5px] border-[#ECECEC] bg-white p-3"
    >
      <View className="gap-0.5">
        <Text numberOfLines={1} className="text-left font-cairo-bold text-[15px] text-[#111111]">
          {item.listing ? listingSubject(item.listing) : INSIGHTS_TEXT.deletedListings}
        </Text>
        {item.listing && (
          <Text
            testID={`insight-${id}-matched`}
            className="text-left font-cairo-semibold text-[13px] text-[#C5A36D]"
          >
            {item.matched === null ? INSIGHTS_TEXT.closed : INSIGHTS_TEXT.suits(item.matched)}
          </Text>
        )}
      </View>
      {item.criteria.length > 0 && <CriterionBars criteria={item.criteria} />}
      {e ? (
        <View className="gap-2">
          <Text className="text-left font-cairo-semibold text-[13px] text-[#111111]">
            {INSIGHTS_TEXT.stories(e.stories)}
          </Text>
          <View className="flex-row gap-2">
            <Tile testID={`insight-${id}-sent`} label={INSIGHTS_TEXT.sent} value={e.sent} />
            <Tile testID={`insight-${id}-viewed`} label={INSIGHTS_TEXT.viewed} value={e.viewed} />
            <Tile
              testID={`insight-${id}-interested`}
              label={INSIGHTS_TEXT.interested}
              value={e.interested}
            />
            <Tile
              testID={`insight-${id}-viewings`}
              label={INSIGHTS_TEXT.viewings}
              value={e.viewings}
            />
          </View>
        </View>
      ) : (
        <Text className="text-left font-cairo text-[12px] text-[#6B6A6A]">
          {INSIGHTS_TEXT.noStory}
        </Text>
      )}
    </View>
  );
}
