import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ClientListKind } from '@/shared/api/clientLists.service';
import ListRowSkeleton from '@/shared/components/skeletons/ListRowSkeleton';
import { FORWARD_MARK, TEXT_DIR } from '@/shared/utils/rtlText';

import BottomBar from '../components/BottomBar';
import ClientsHeader from '../components/ClientsHeader';
import { SheetButton } from '../components/ClientSheet';
import ListNameSheet from './ListNameSheet';
import { LISTS_TEXT } from './strings';
import { useClientListMutations, useClientLists } from './useClientLists';

/**
 * Business Stories A3 «القوائم»: the business's client lists with their
 * sizes, the suggested lists it hasn't made (one tap makes one), and
 * «قائمة جديدة».
 */
export default function ClientListsScreen() {
  const router = useRouter();
  const data = useClientLists();
  const m = useClientListMutations();
  const nameRef = useRef<BottomSheetModal>(null);

  const createSuggested = (name: string, kind: ClientListKind) =>
    void m.create(name, kind);
  const createNamed = async (name: string) => {
    const list = await m.create(name);
    if (list) nameRef.current?.dismiss();
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={LISTS_TEXT.title} onBack={() => router.back()} />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 16, gap: 16 }}
        refreshControl={
          <RefreshControl refreshing={data.isRefetching} onRefresh={data.refetch} />
        }
      >
        {data.suggestions.length > 0 && (
          <View testID="client-lists-suggestions" className="gap-2 pt-2">
            <Text
              className="font-cairo-semibold text-[14px] text-[#6B6A6A]"
              style={TEXT_DIR}
            >
              {`${LISTS_TEXT.suggested} · ${LISTS_TEXT.suggestedHint}`}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {data.suggestions.map((s) => (
                <TouchableOpacity
                  key={s.kind}
                  testID={`client-lists-suggest-${s.kind}`}
                  activeOpacity={0.8}
                  disabled={m.busy}
                  onPress={() => createSuggested(s.name, s.kind)}
                  className="h-9 flex-row items-center gap-1 rounded-full border-[0.5px] border-[#C5A36D] bg-white px-4"
                >
                  <Feather name="plus" size={14} color="#15304D" />
                  <Text className="font-cairo-semibold text-[13px] text-[#15304D]">
                    {s.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View className="gap-2">
          {data.isLoading ? (
            [1, 2, 3].map((k) => <ListRowSkeleton key={k} />)
          ) : data.isError ? (
            <View testID="client-lists-error" className="items-center gap-2 py-10">
              <Text className="font-cairo-semibold text-[15px] text-[#111111]">
                {LISTS_TEXT.error}
              </Text>
              <TouchableOpacity onPress={() => void data.refetch()} hitSlop={8}>
                <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
                  {LISTS_TEXT.retry}
                </Text>
              </TouchableOpacity>
            </View>
          ) : data.lists.length === 0 ? (
            <View testID="client-lists-empty" className="items-center gap-1 py-10">
              <Text
                style={TEXT_DIR}
                className="font-cairo-semibold text-[15px] text-[#111111]"
              >
                {LISTS_TEXT.emptyTitle}
              </Text>
              <Text className="text-center font-cairo text-[13px] text-[#6B6A6A]">
                {LISTS_TEXT.emptyBody}
              </Text>
            </View>
          ) : (
            data.lists.map((l) => (
              <TouchableOpacity
                key={l.id}
                testID={`client-list-row-${l.id}`}
                activeOpacity={0.8}
                onPress={() => router.push(`/client-list/${l.id}` as never)}
                className="flex-row items-center gap-3 rounded-lg border-[0.3px] border-[#ECECEC] bg-white px-3 py-4"
              >
                <View
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: l.color ?? '#C5A36D' }}
                />
                <View className="flex-1 gap-0.5">
                  <Text
                    numberOfLines={1}
                    className="font-cairo-semibold text-[15px] text-[#111111]"
                    style={TEXT_DIR}
                  >
                    {l.name}
                  </Text>
                  <Text
                    className="font-cairo text-[12px] text-[#6B6A6A]"
                    style={TEXT_DIR}
                  >
                    {LISTS_TEXT.members(l.memberCount)}
                  </Text>
                </View>
                <Text className="font-cairo text-[18px] text-[#A6A6A6]">{FORWARD_MARK}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      <BottomBar>
        <SheetButton
          testID="client-lists-new"
          label={LISTS_TEXT.newList}
          onPress={() => nameRef.current?.present()}
        />
      </BottomBar>
      <ListNameSheet ref={nameRef} saving={m.busy} onSave={(n) => void createNamed(n)} />
    </SafeAreaView>
  );
}
