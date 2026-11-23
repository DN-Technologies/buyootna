import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Text, TouchableOpacity, View } from 'react-native';

import { nameInitials } from '@/shared/utils/nameInitials';

import type { StoryAuthor } from '../types';

interface StoryRingProps {
  author: Pick<StoryAuthor, 'name' | 'logoUrl'>;
  hasUnseen: boolean;
  // Some stories watched, new ones left: a dashed gold ring («القصص» list)
  partial?: boolean;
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

/**
 * A provider's avatar inside its story ring: gold while unseen, grey after.
 * With `partial`, dashed gold while some are left to watch.
 */
export default function StoryRing({
  author,
  hasUnseen,
  partial = false,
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
      accessibilityLabel={`قصص ${author.name}`}
      accessibilityState={{ selected: hasUnseen }}
    >
      {ringState === 'partial' ? (
        <View
          testID={testID ? `${testID}-partial` : undefined}
          className="items-center justify-center border-2 border-dashed"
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
