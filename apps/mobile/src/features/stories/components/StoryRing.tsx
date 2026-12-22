import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { t } from '@/shared/i18n';
import { DEFAULT_AVATARS } from '@/shared/utils/defaultProfileImages';
import { nameInitials } from '@/shared/utils/nameInitials';

import type { StoryAuthor } from '../types';

interface StoryRingProps {
  author: Pick<StoryAuthor, 'name' | 'logoUrl'> & Partial<Pick<StoryAuthor, 'type'>>;
  hasUnseen: boolean;
  // Some stories watched, new ones left
  partial?: boolean;
  // Each live story, watched or not: with 2+, the ring is one arc per
  // story, gold unwatched and grey watched (owner: the dashed border drew
  // dozens of dashes for two stories)
  segments?: boolean[];
  // «القصص» list (Figma 9377:35314): a solid gold, thin ring
  variant?: 'tray' | 'list';
  size?: number;
  // 'rounded': a rounded rectangle (company logos on cards, owner); the
  // stories tray stays round
  shape?: 'circle' | 'rounded';
  onPress?: () => void;
  testID?: string;
}

const GOLD = '#C5A36D';
const GREY = '#D7D7D7';

const point = (c: number, r: number, deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return `${c + r * Math.cos(rad)} ${c + r * Math.sin(rad)}`;
};

/** The arcs: clockwise from the top, a small gap between stories. */
export function segmentArcs(count: number, size: number, stroke: number) {
  const c = size / 2;
  const r = c - stroke / 2;
  const span = 360 / count;
  // About 4pt of gap, never more than a third of an arc
  const gap = Math.min((4 / r) * (180 / Math.PI), span / 3);
  return Array.from({ length: count }, (_, i) => {
    const start = -90 + i * span + gap / 2;
    const end = start + span - gap;
    const large = end - start > 180 ? 1 : 0;
    return `M ${point(c, r, start)} A ${r} ${r} 0 ${large} 1 ${point(c, r, end)}`;
  });
}

/**
 * A provider's avatar inside its story ring: gold while unseen, grey after.
 * With `segments` (2+ stories), one arc per story; otherwise a partly
 * watched ring stays gold.
 */
export default function StoryRing({
  author,
  hasUnseen,
  partial = false,
  segments,
  variant = 'tray',
  size = 64,
  shape = 'circle',
  onPress,
  testID,
}: StoryRingProps) {
  const isList = variant === 'list';
  // The list's ring is 1/34 of the avatar, with a hairline white gap
  const inner = isList ? size * 0.9412 : size - 6;
  const rounded = shape === 'rounded';
  const outerRadius = rounded ? Math.round(size * 0.22) : size / 2;
  const innerRadius = rounded ? Math.max(4, outerRadius - (size - inner) / 2) : inner / 2;
  const ringState = !hasUnseen ? 'seen' : partial ? 'partial' : 'unseen';
  const avatar = (
    <View
      className={`items-center justify-center overflow-hidden border-white bg-[#FBEFCD] ${
        isList ? '' : 'border-2'
      }`}
      style={{
        width: inner,
        height: inner,
        borderRadius: innerRadius,
        ...(isList ? { borderWidth: size * 0.0147 } : {}),
      }}
    >
      {author.logoUrl ? (
        <Image
          source={{ uri: author.logoUrl }}
          contentFit="cover"
          style={{ width: '100%', height: '100%' }}
        />
      ) : author.type ? (
        <Image
          testID={testID ? `${testID}-default` : undefined}
          source={DEFAULT_AVATARS[author.type]}
          contentFit="cover"
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <Text className="font-cairo-bold text-[18px] text-[#15304D]">
          {nameInitials(author.name)}
        </Text>
      )}
    </View>
  );

  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={t('stories.storiesOf', { name: author.name })}
      accessibilityState={{ selected: hasUnseen }}
    >
      {segments && segments.length > 1 && !rounded ? (
        <View
          testID={testID ? `${testID}-${ringState}` : undefined}
          className="items-center justify-center"
          style={{ width: size, height: size }}
        >
          <Svg
            testID={testID ? `${testID}-segments` : undefined}
            width={size}
            height={size}
            style={{ position: 'absolute', top: 0, left: 0 }}
          >
            {segmentArcs(segments.length, size, (size - inner) / 2).map(
              (d, i) => (
                <Path
                  key={i}
                  testID={testID ? `${testID}-arc-${i}` : undefined}
                  d={d}
                  stroke={segments[i] ? GREY : GOLD}
                  strokeWidth={(size - inner) / 2}
                  strokeLinecap="round"
                  fill="none"
                />
              ),
            )}
          </Svg>
          {avatar}
        </View>
      ) : ringState === 'partial' ? (
        // Without the stories (a company card's summary): gold, as unseen
        <View
          testID={testID ? `${testID}-partial` : undefined}
          className="items-center justify-center border-2"
          style={{ width: size, height: size, borderColor: GOLD, borderRadius: outerRadius }}
        >
          {avatar}
        </View>
      ) : isList ? (
        <View
          testID={testID ? `${testID}-${ringState}` : undefined}
          className="items-center justify-center"
          style={{
            width: size,
            height: size,
            borderRadius: outerRadius,
            backgroundColor: ringState === 'unseen' ? GOLD : GREY,
          }}
        >
          {avatar}
        </View>
      ) : hasUnseen ? (
        <LinearGradient
          testID={testID ? `${testID}-unseen` : undefined}
          colors={['#FFD084', '#B28648']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: size,
            height: size,
            borderRadius: outerRadius,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {avatar}
        </LinearGradient>
      ) : (
        <View
          testID={testID ? `${testID}-seen` : undefined}
          className="items-center justify-center border-2 border-[#D7D7D7]"
          style={{ width: size, height: size, borderRadius: outerRadius }}
        >
          {avatar}
        </View>
      )}
    </TouchableOpacity>
  );
}
