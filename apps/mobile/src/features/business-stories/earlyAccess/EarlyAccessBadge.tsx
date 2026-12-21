import { Feather } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { hoursLeft } from './earlyAccess';
import { EARLY_ACCESS_TEXT } from './strings';

interface Props {
  // The story's publicAt (only a private early-access story has it)
  publicAt?: string;
  // The author sees when it goes up for everyone; a member, «حصري لك»
  isMine: boolean;
  now?: number;
}

/**
 * Business Stories B7 «وصول مبكر», under the story's header: «حصري لك» for
 * the clients who have it first, «للجميع بعد n ساعة» for its author.
 * Nothing once the time has come.
 */
export default function EarlyAccessBadge({ publicAt, isMine, now = Date.now() }: Props) {
  const left = hoursLeft(publicAt, now);
  if (left === null) return null;
  const label = isMine ? EARLY_ACCESS_TEXT.forEveryoneIn(left) : EARLY_ACCESS_TEXT.exclusive;
  return (
    <View
      testID="story-early-access"
      accessibilityLabel={label}
      className="flex-row items-center self-start rounded-full bg-[#FFD084] px-[10px] py-[2px]"
      style={{ gap: 4 }}
    >
      <Feather name="star" size={12} color="#15304D" />
      <Text className="font-cairo-semibold text-[12px] leading-[20px] text-[#15304D]">
        {label}
      </Text>
    </View>
  );
}
