import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import type { StoryPoll } from '@/shared/api/storyPolls.service';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

import { percentages } from './poll';
import { POLL_TEXT } from './strings';

const NAVY = '#15304D';
const GOLD = '#C5A36D';

interface Props {
  poll: StoryPoll;
  onVote: (option: number) => void;
  // The author: «عرض المصوّتين»
  onVoters?: () => void;
}

/**
 * Business Stories B2: the poll over the story, a white card. Before
 * voting, one button per answer; after it (or for the author), bars with
 * percentages, the chosen answer marked. Results the author hides show
 * only the chosen answer.
 */
export default function StoryPollSticker({ poll, onVote, onVoters }: Props) {
  const voted = poll.myVote !== null;
  const results = poll.counts;
  const percent = results ? percentages(results) : null;
  const answering = !poll.mine && !voted;

  return (
    <View
      testID="story-poll"
      className="w-full rounded-[20px] bg-white px-4 py-4"
      style={{ gap: 10, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, elevation: 4 }}
    >
      <Text
        className="text-center font-cairo-bold text-[16px] text-[#111111]"
        style={{ ...CONTENT_TEXT, textAlign: 'center' }}
      >
        {poll.question}
      </Text>
      {poll.options.map((option, i) => {
        const chosen = poll.myVote === i;
        const share = percent?.[i] ?? null;
        return (
          <TouchableOpacity
            key={option}
            testID={`story-poll-option-${i}`}
            disabled={!answering}
            onPress={() => onVote(i)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ selected: chosen, disabled: !answering }}
            accessibilityLabel={share !== null ? `${option} ${share}%` : option}
            className="h-[44px] justify-center overflow-hidden rounded-[22px] border px-4"
            style={{ borderColor: chosen ? GOLD : '#E5E7EB' }}
          >
            {share !== null && (
              // The whole pill, split by flex: the share fills from the
              // start exactly (a % width on an absolute child left a gap)
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
                <View
                  testID={`story-poll-bar-${i}`}
                  style={{ flex: share, backgroundColor: chosen ? '#F3E7D2' : '#F1F5F9' }}
                />
                <View style={{ flex: 100 - share }} />
              </View>
            )}
            <View className="flex-row items-center justify-between">
              <Text
                numberOfLines={1}
                className="shrink font-cairo-semibold text-[14px]"
                style={{ ...TEXT_DIR, color: NAVY }}
              >
                {chosen ? `✓ ${option}` : option}
              </Text>
              {share !== null && (
                <Text className="font-cairo-bold text-[14px]" style={{ color: NAVY }}>
                  {share}%
                </Text>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
      {poll.mine && (
        <TouchableOpacity
          testID="story-poll-voters"
          onPress={onVoters}
          accessibilityRole="button"
          className="flex-row items-center justify-center pt-1"
        >
          <Text className="font-cairo-semibold text-[13px]" style={{ color: NAVY }}>
            {`${POLL_TEXT.votes(poll.total ?? 0)} · ${POLL_TEXT.showVoters}`}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
