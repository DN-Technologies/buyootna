import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import Pills from '@/features/company-clients/components/Pills';
import type { LeadStatus } from '@/shared/api/leads.service';
import ListRowSkeleton from '@/shared/components/skeletons/ListRowSkeleton';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import MatchingInsightsEntry from '../insights/MatchingInsightsEntry';
import { LeadRow } from './LeadParts';
import { LEAD_STATUS_LABEL, LEAD_TABS, LEADS_TEXT } from './strings';
import { useLeads } from './useLeads';

type Tab = LeadStatus | 'ALL';

/**
 * Business Stories C4 «العملاء المحتملون»: the business's leads by stage
 * (chips with counts), newest activity first. A lead opens its page.
 */
export default function LeadsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('ALL');
  const data = useLeads(tab);
  // Every tab's first page brings all the counts; kept while another loads
  const [counts, setCounts] = useState(data.counts);
  useEffect(() => {
    if (Object.keys(data.counts).length > 0) setCounts(data.counts);
  }, [data.counts]);

  const options = LEAD_TABS.map((key) => ({
    key,
    label: LEADS_TEXT.tab(key === 'ALL' ? LEADS_TEXT.all : LEAD_STATUS_LABEL[key], counts[key]),
  }));

  const empty = data.isLoading ? (
    <View className="gap-2">
      {[1, 2, 3].map((k) => (
        <ListRowSkeleton key={k} />
      ))}
    </View>
  ) : data.isError ? (
    <View testID="leads-error" className="items-center gap-2 py-10">
      <Text className="font-cairo-semibold text-[15px] text-[#111111]">{LEADS_TEXT.error}</Text>
      <TouchableOpacity onPress={data.refetch} hitSlop={8}>
        <Text className="font-cairo-semibold text-[14px] text-[#15304D]">{LEADS_TEXT.retry}</Text>
      </TouchableOpacity>
    </View>
  ) : (
    <View testID="leads-empty" className="items-center gap-1 py-10">
      <Text
        style={TEXT_DIR}
        className="font-cairo-semibold text-[15px] text-[#111111]"
      >
        {tab === 'ALL' ? LEADS_TEXT.emptyTitle : LEADS_TEXT.emptyStage}
      </Text>
      {tab === 'ALL' && (
        <Text className="text-center font-cairo text-[13px] text-[#6B6A6A]">
          {LEADS_TEXT.emptyBody}
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={LEADS_TEXT.title} onBack={() => router.back()} />
      <View className="pb-3">
        <Pills testID="leads-tab" options={options} selected={tab} onSelect={setTab} />
      </View>
      <FlatList
        testID="leads-list"
        data={data.leads}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 8 }}
        renderItem={({ item }) => (
          <LeadRow lead={item} onPress={() => router.push(`/lead/${item.id}` as never)} />
        )}
        // D3: the «المطابقة» card above all leads
        ListHeaderComponent={tab === 'ALL' ? <MatchingInsightsEntry /> : null}
        ListEmptyComponent={empty}
        onEndReached={data.loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          data.loadingMore ? <ActivityIndicator color="#15304D" className="py-4" /> : null
        }
        refreshControl={<RefreshControl refreshing={data.isRefetching} onRefresh={data.refetch} />}
      />
    </SafeAreaView>
  );
}
