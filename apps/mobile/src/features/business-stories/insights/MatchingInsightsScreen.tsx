import { useRouter } from 'expo-router';
import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { SheetButton } from '@/features/company-clients/components/ClientSheet';
import ListRowSkeleton from '@/shared/components/skeletons/ListRowSkeleton';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';

import ListingInsightCard from './ListingInsightCard';
import { INSIGHTS_TEXT } from './strings';
import { useMatchingInsights } from './useMatchingInsights';

/**
 * Business Stories D3 «المطابقة»: per ad, who it suits now and on what, and
 * what the stories sent to its matches brought. Nothing with the flag off.
 */
export default function MatchingInsightsScreen() {
  const router = useRouter();
  const on = useFeatureFlag('business-stories');
  const { data, isLoading, isError, isRefetching, refetch } = useMatchingInsights();
  const listings = data?.listings ?? [];
  const sentAny = listings.some((l) => l.engagement);

  let body;
  if (isLoading) {
    body = [1, 2].map((k) => <ListRowSkeleton key={k} />);
  } else if (isError) {
    body = (
      <View testID="insights-error" className="items-center gap-2 py-10">
        <Text className="font-cairo-semibold text-[15px] text-[#111111]">{INSIGHTS_TEXT.error}</Text>
        <TouchableOpacity onPress={() => void refetch()} hitSlop={8}>
          <Text className="font-cairo-semibold text-[14px] text-[#15304D]">{INSIGHTS_TEXT.retry}</Text>
        </TouchableOpacity>
      </View>
    );
  } else if (listings.length === 0) {
    body = (
      <View testID="insights-empty" className="items-center gap-2 py-10">
        <Text className="font-cairo-semibold text-[15px] text-[#111111]">
          {INSIGHTS_TEXT.emptyTitle}
        </Text>
        <Text className="text-center font-cairo text-[13px] leading-[20px] text-[#6B6A6A]">
          {INSIGHTS_TEXT.emptyBody}
        </Text>
        <View className="mt-2 w-full flex-row">
          <SheetButton
            testID="insights-open-clients"
            label={INSIGHTS_TEXT.emptyAction}
            onPress={() => router.push('/company-clients' as never)}
          />
        </View>
      </View>
    );
  } else {
    body = (
      <>
        {!sentAny && (
          <Text
            testID="insights-how-to"
            className="rounded-md border-[0.5px] border-[#C5A36D] bg-[#FBF6EC] px-3 py-3 text-left font-cairo text-[13px] leading-[20px] text-[#15304D]"
          >
            {INSIGHTS_TEXT.howTo}
          </Text>
        )}
        {listings.map((item) => (
          <ListingInsightCard key={item.listing?.id ?? 'deleted'} item={item} />
        ))}
        {data && data.liveTotal > data.liveChecked && (
          <Text className="text-left font-cairo text-[12px] text-[#6B6A6A]">
            {INSIGHTS_TEXT.newest(data.liveChecked)}
          </Text>
        )}
      </>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={INSIGHTS_TEXT.title} onBack={() => router.back()} />
      {on && (
        <ScrollView
          testID="insights-list"
          contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 10 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
        >
          <Text className="text-left font-cairo text-[13px] leading-[20px] text-[#6B6A6A]">
            {INSIGHTS_TEXT.intro(data?.days ?? 30)}
          </Text>
          {body}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
