import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetFlatList,
  BottomSheetModal,
} from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { forwardRef, useCallback, useMemo } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import type { PollVoter, StoryPoll } from '@/shared/api/storyPolls.service';

import { percentages } from './poll';
import { POLL_TEXT } from './strings';
import { usePollVoters } from './useStoryPolls';

const NAVY = '#15304D';

interface Props {
  // The author's poll whose voters are shown; null while closed
  poll: StoryPoll | null;
  onClose?: () => void;
}

function VoterRow({ voter, answer }: { voter: PollVoter; answer: string }) {
  return (
    <View testID={`poll-voter-${voter.identityId}`} className="flex-row items-center gap-3 px-4 py-2.5">
      <View className="size-11 items-center justify-center overflow-hidden rounded-full bg-[#DEE3E8]">
        {voter.avatarUrl ? (
          <Image
            source={{ uri: voter.avatarUrl }}
            contentFit="cover"
            style={{ width: '100%', height: '100%' }}
          />
        ) : (
          <Text className="font-cairo-bold text-[16px] text-[#15304D]">
            {voter.name.trim().charAt(0)}
          </Text>
        )}
      </View>
      <Text
        numberOfLines={1}
        className="flex-1 font-cairo-semibold text-[14px] text-[#111111]"
        style={{ writingDirection: 'rtl' }}
      >
        {voter.name}
      </Text>
      <View className="max-w-[45%] rounded-full bg-[#F3E7D2] px-3 py-1">
        <Text
          numberOfLines={1}
          className="font-cairo-semibold text-[12px]"
          style={{ writingDirection: 'rtl', color: NAVY }}
        >
          {answer}
        </Text>
      </View>
    </View>
  );
}

/**
 * Business Stories B2 «المصوّتون»: the author's results per answer, then
 * who voted and for what, newest first (owner, 2026-12-08: names and
 * answers, like Instagram).
 */
const PollVotersSheet = forwardRef<BottomSheetModal, Props>(({ poll, onClose }, ref) => {
  const snapPoints = useMemo(() => ['60%'], []);
  const voters = usePollVoters(poll?.storyId ?? null);
  const items = voters.data?.pages.flatMap((p) => p.items) ?? [];
  const counts = poll?.counts ?? [];
  const percent = percentages(counts);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      backdropComponent={renderBackdrop}
      onDismiss={onClose}
    >
      {poll && (
        <View testID="poll-voters-sheet" className="px-4 pb-2" style={{ gap: 6 }}>
          <Text
            className="text-left font-cairo-semibold text-[16px] text-[#111111]"
            style={{ writingDirection: 'rtl' }}
          >
            {`${POLL_TEXT.votersTitle} · ${poll.total ?? 0}`}
          </Text>
          <Text
            className="text-left font-cairo text-[13px] text-[#6B6A6A]"
            style={{ writingDirection: 'rtl' }}
          >
            {poll.question}
          </Text>
          {poll.options.map((option, i) => (
            <View key={option} className="flex-row items-center justify-between">
              <Text
                numberOfLines={1}
                className="shrink font-cairo-medium text-[13px] text-[#111111]"
                style={{ writingDirection: 'rtl' }}
              >
                {option}
              </Text>
              <Text testID={`poll-result-${i}`} className="font-cairo-semibold text-[13px] text-[#15304D]">
                {`${percent[i] ?? 0}% · ${counts[i] ?? 0}`}
              </Text>
            </View>
          ))}
        </View>
      )}
      {voters.isLoading ? (
        <ActivityIndicator className="mt-6" color={NAVY} />
      ) : voters.isError ? (
        <View className="mt-6 items-center gap-2">
          <Text className="font-cairo-medium text-[14px] text-[#6B6A6A]">{POLL_TEXT.votersFailed}</Text>
          <TouchableOpacity testID="poll-voters-retry" onPress={() => void voters.refetch()}>
            <Text className="font-cairo-semibold text-[14px] text-[#15304D]">{POLL_TEXT.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <BottomSheetFlatList
          testID="poll-voters-list"
          data={items}
          keyExtractor={(v: PollVoter) => v.identityId}
          renderItem={({ item }: { item: PollVoter }) => (
            <VoterRow voter={item} answer={poll?.options[item.option] ?? ''} />
          )}
          onEndReached={() => {
            if (voters.hasNextPage && !voters.isFetchingNextPage) void voters.fetchNextPage();
          }}
          ListEmptyComponent={
            <Text className="mt-6 text-center font-cairo-medium text-[14px] text-[#6B6A6A]">
              {POLL_TEXT.noVoters}
            </Text>
          }
        />
      )}
    </BottomSheetModal>
  );
});

PollVotersSheet.displayName = 'PollVotersSheet';

export default PollVotersSheet;
