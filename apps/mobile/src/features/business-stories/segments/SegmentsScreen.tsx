import { useRouter } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BottomBar from '@/features/company-clients/components/BottomBar';
import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { useClientLists } from '@/features/company-clients/lists/useClientLists';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { describeCondition } from './describe';
import { SEGMENTS_TEXT } from './strings';
import { useSegments } from './useSegments';

/**
 * Business Stories A2 «الشرائح الذكية»: the business's segments, each with
 * its conditions and who it reaches now; «شريحة جديدة».
 */
export default function SegmentsScreen() {
  const router = useRouter();
  const { data = [], isLoading, isRefetching, refetch } = useSegments();
  const lists = useClientLists();
  const listName = (id: string) => lists.lists.find((l) => l.id === id)?.name;

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={SEGMENTS_TEXT.title} onBack={() => router.back()} />
      {isLoading ? (
        <ActivityIndicator className="mt-10" color="#15304D" />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 10 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        >
          <Text style={TEXT_DIR} className="font-cairo text-[13px] leading-[20px] text-[#6B6A6A]">
            {SEGMENTS_TEXT.intro}
          </Text>
          {data.length === 0 ? (
            <Text
              testID="segments-empty"
              style={TEXT_DIR}
              className="mt-6 text-center font-cairo-semibold text-[15px] text-[#111111]"
            >
              {SEGMENTS_TEXT.empty}
            </Text>
          ) : (
            data.map((s) => (
              <TouchableOpacity
                key={s.id}
                testID={`segment-${s.id}`}
                activeOpacity={0.8}
                onPress={() => router.push(`/segment/${s.id}` as never)}
                className="gap-1.5 rounded-md border-[0.5px] border-[#ECECEC] bg-white p-3"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Text
                    style={TEXT_DIR}
                    className="flex-1 font-cairo-bold text-[15px] text-[#111111]"
                    numberOfLines={1}
                  >
                    {s.name}
                  </Text>
                  <Text style={TEXT_DIR} className="font-cairo-semibold text-[13px] text-[#C5A36D]">
                    {SEGMENTS_TEXT.members(s.count)}
                  </Text>
                </View>
                <Text
                  style={TEXT_DIR}
                  className="font-cairo text-[13px] text-[#6B6A6A]"
                  numberOfLines={2}
                >
                  {(s.rules?.conditions ?? [])
                    .map((c) => describeCondition(c, listName))
                    .join(s.rules?.op === 'ANY' ? t('bstories.segments.or') : ' · ')}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
      <BottomBar>
        <SheetButton
          testID="segments-create"
          label={SEGMENTS_TEXT.create}
          onPress={() => router.push('/segment/new' as never)}
        />
      </BottomBar>
    </SafeAreaView>
  );
}
