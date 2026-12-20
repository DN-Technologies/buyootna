import { Feather } from '@expo/vector-icons';
import type { ViewStyle } from 'react-native';
import { Text, View } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import type { PulseItem } from '@/shared/api/pulse.service';
import PulseNotch from '@/shared/components/pulse/PulseNotch';

import { GOLD } from './constants';
import { timeOfDayGlyph } from './timeOfDay';

// What the gap between the photo and ‹ shows, most pressing first
export type PillGapState = 'unread' | 'pulse' | 'time' | null;

// Centred between the photo and ‹
const MIDDLE = 'absolute inset-0 items-center justify-center';

export function pillGapState(
  signedIn: boolean,
  unread: number,
  pulse: PulseItem[],
): PillGapState {
  if (!signedIn) return null;
  if (unread > 0) return 'unread';
  return pulse.length > 0 ? 'pulse' : 'time';
}

interface PillGapProps {
  state: PillGapState;
  unread: number;
  pulse: PulseItem[];
  open: boolean;
  quickViewOpen: boolean;
  // Fades out as the pill opens
  fadeStyle: AnimatedStyle<ViewStyle>;
  onOpenQuickView: () => void;
}

/**
 * The gap beside the photo: the red unread count, else the notch (what's
 * going on, opening the quick view), else the time of day.
 */
export default function PillGap({
  state,
  unread,
  pulse,
  open,
  quickViewOpen,
  fadeStyle,
  onOpenQuickView,
}: PillGapProps) {
  if (state === 'unread') {
    return (
      <Animated.View pointerEvents="none" className={MIDDLE} style={fadeStyle}>
        <View
          testID="avatar-pill-count"
          className="size-[22px] items-center justify-center rounded-full bg-[#BA0003]"
        >
          {/* Line height = the circle, so the digit sits in its middle */}
          <Text
            className="font-cairo-bold text-[12px] leading-[22px] text-white"
            style={{ textAlign: 'center', includeFontPadding: false }}
            maxFontSizeMultiplier={1.1}
          >
            {unread > 9 ? '9+' : unread}
          </Text>
        </View>
      </Animated.View>
    );
  }

  if (state === 'pulse') {
    return (
      <Animated.View
        pointerEvents={open ? 'none' : 'auto'}
        className={MIDDLE}
        style={fadeStyle}
      >
        <PulseNotch
          items={pulse}
          paused={open || quickViewOpen}
          onPress={onOpenQuickView}
        />
      </Animated.View>
    );
  }

  if (state === 'time') {
    // Read on each render: the badges reload on every focus of the home
    const glyph = timeOfDayGlyph(new Date().getHours());
    return (
      <Animated.View
        testID="avatar-pill-time"
        pointerEvents="none"
        accessibilityLabel={glyph.label}
        className={MIDDLE}
        style={fadeStyle}
      >
        <Feather
          testID={`avatar-pill-time-${glyph.icon}`}
          name={glyph.icon}
          size={16}
          color={GOLD}
        />
      </Animated.View>
    );
  }

  return null;
}
