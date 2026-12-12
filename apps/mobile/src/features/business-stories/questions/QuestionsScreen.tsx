import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import Pills from '@/features/company-clients/components/Pills';
import type { InboxQuestion, InboxTab } from '@/shared/api/storyQuestions.service';
import ListRowSkeleton from '@/shared/components/skeletons/ListRowSkeleton';
import { showAlert } from '@/shared/utils/alert';
import { formatTimeAgo } from '@/shared/utils/helpers/time';

import AnswerSheet from './AnswerSheet';
import { INBOX_TABS, QUESTIONS_TEXT } from './strings';
import { useQuestionActions, useQuestionsInbox } from './useStoryQuestions';

const STATE_LABEL: Partial<Record<InboxQuestion['state'], string>> = {
  ANSWERED_PUBLIC: QUESTIONS_TEXT.answeredPublic,
  ANSWERED_PRIVATE: QUESTIONS_TEXT.answeredPrivate,
  HIDDEN: QUESTIONS_TEXT.hidden,
};

function QuestionRow({ q, onPress }: { q: InboxQuestion; onPress: () => void }) {
  const note = STATE_LABEL[q.state] ?? (q.story.live ? null : QUESTIONS_TEXT.storyEnded);
  return (
    <TouchableOpacity
      testID={`question-${q.id}`}
      onPress={onPress}
      activeOpacity={0.8}
      className="flex-row gap-3 rounded-2xl bg-white p-3"
    >
      <View className="size-10 items-center justify-center overflow-hidden rounded-full bg-[#DEE3E8]">
        {q.asker.avatarUrl ? (
          <Image source={{ uri: q.asker.avatarUrl }} style={{ width: '100%', height: '100%' }} />
        ) : (
          <Text className="font-cairo-bold text-[15px] text-[#15304D]">
            {q.asker.name.trim().charAt(0)}
          </Text>
        )}
      </View>
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center justify-between">
          <Text
            numberOfLines={1}
            className="shrink font-cairo-semibold text-[14px] text-[#111111]"
            style={{ writingDirection: 'rtl' }}
          >
            {q.asker.name}
          </Text>
          <Text className="font-cairo text-[12px] text-[#6B6A6A]">{formatTimeAgo(q.createdAt)}</Text>
        </View>
        <Text
          numberOfLines={3}
          className="text-left font-cairo text-[14px] text-[#111111]"
          style={{ writingDirection: 'rtl' }}
        >
          {q.body}
        </Text>
        {q.answer && (
          <Text
            numberOfLines={2}
            className="text-left font-cairo text-[13px] text-[#15304D]"
            style={{ writingDirection: 'rtl' }}
          >
            {q.answer}
          </Text>
        )}
        {note && (
          <Text
            className="text-left font-cairo-medium text-[12px] text-[#C5A36D]"
            style={{ writingDirection: 'rtl' }}
          >
            {note}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

/**
 * Business Stories C3 «الأسئلة»: questions on the business's stories by
 * tab (new, answered, hidden), newest first. A question opens the answer
 * sheet: in the chat, publicly on the story, or hide.
 */
export default function QuestionsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<InboxTab>('PENDING');
  const inbox = useQuestionsInbox(tab);
  const items = inbox.data?.pages.flatMap((p) => p.items) ?? [];
  // Kept while another tab loads
  const firstCounts = inbox.data?.pages[0]?.counts;
  const [counts, setCounts] = useState(firstCounts);
  useEffect(() => {
    if (firstCounts) setCounts(firstCounts);
  }, [firstCounts]);

  const sheet = useRef<BottomSheetModal>(null);
  const [open, setOpen] = useState<InboxQuestion | null>(null);
  const { answer, hide } = useQuestionActions((message) => showAlert('', message));

  const options = INBOX_TABS.map((t) => ({
    key: t.key,
    label: counts ? `${t.label} ${counts[t.key]}` : t.label,
  }));
  const emptyText =
    tab === 'PENDING'
      ? QUESTIONS_TEXT.emptyPending
      : tab === 'ANSWERED'
        ? QUESTIONS_TEXT.emptyAnswered
        : QUESTIONS_TEXT.emptyHidden;

  const empty = inbox.isLoading ? (
    <View className="gap-2">
      {[1, 2, 3].map((k) => (
        <ListRowSkeleton key={k} />
      ))}
    </View>
  ) : inbox.isError ? (
    <View testID="questions-error" className="items-center gap-2 py-10">
      <Text className="font-cairo-semibold text-[15px] text-[#111111]">{QUESTIONS_TEXT.loadFailed}</Text>
      <TouchableOpacity onPress={() => void inbox.refetch()} hitSlop={8}>
        <Text className="font-cairo-semibold text-[14px] text-[#15304D]">{QUESTIONS_TEXT.retry}</Text>
      </TouchableOpacity>
    </View>
  ) : (
    <View testID="questions-empty" className="items-center py-10">
      <Text className="font-cairo-semibold text-[15px] text-[#111111]">{emptyText}</Text>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={QUESTIONS_TEXT.inboxTitle} onBack={() => router.back()} />
      <View className="pb-3">
        <Pills testID="questions-tab" options={options} selected={tab} onSelect={setTab} />
      </View>
      <FlatList
        testID="questions-list"
        data={items}
        keyExtractor={(q) => q.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 8 }}
        renderItem={({ item }) => (
          <QuestionRow
            q={item}
            onPress={() => {
              setOpen(item);
              sheet.current?.present();
            }}
          />
        )}
        ListEmptyComponent={empty}
        onEndReached={() => {
          if (inbox.hasNextPage && !inbox.isFetchingNextPage) void inbox.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          inbox.isFetchingNextPage ? <ActivityIndicator color="#15304D" className="py-4" /> : null
        }
        refreshControl={
          <RefreshControl refreshing={inbox.isRefetching} onRefresh={() => void inbox.refetch()} />
        }
      />
      <AnswerSheet
        ref={sheet}
        question={open}
        busy={answer.isPending || hide.isPending}
        onAnswer={(mode, text, done) =>
          open && answer.mutate({ id: open.id, mode, answer: text }, { onSuccess: done })
        }
        onHide={(done) => open && hide.mutate(open.id, { onSuccess: done })}
        onDismiss={() => setOpen(null)}
      />
    </SafeAreaView>
  );
}
