import { useIsFocused } from '@react-navigation/native';
import { Image } from 'expo-image';
import { useEffect, useId, useState } from 'react';
import { AppState, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { t } from '@/shared/i18n';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Figma 11629:29164 «saved»: an 18pt icon, one 2 s loop (get_motion_context)
const SIZE = 18;
const LOOP_MS = 2000;
const LOOPS = 3;
// Where every layer has landed (ring full, bounce and dot settled): the
// resting frame after the third loop, and the static frame
export const REST = LOOPS - 1 + 0.85;

const GREEN = '#22C55E';
const LIME = '#A3E635';
// Loops 2 and 3 (owner: as the reference video): the tab bar's navy
const NAVY = '#15304D';

// The ring: r 9 round the icon's centre, 1.65 stroke (it overhangs the 18pt
// box by 0.825, as in Figma). Drawn from 12 o'clock, clockwise.
const RING_BOX = 20;
const C = RING_BOX / 2;
const R = 9;
const RING = `M${C} ${C - R} A${R} ${R} 0 1 1 ${C} ${C + R} A${R} ${R} 0 1 1 ${C} ${C - R}`;
const CIRCUMFERENCE = 2 * Math.PI * R;

// Keyframes as Figma has them, t = 0…1 of a loop
const DRAW_T = [0, 0.4];
const SPIN_T = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.44];
const SPIN_DEG = [0, 1.843, 7.647, 17.455, 30.387, 44.365, 56.802, 65.842, 70.83, 72];
const BOUNCE_T = [0.32, 0.35, 0.4, 0.45, 0.48, 0.5, 0.55, 0.6, 0.64, 0.65, 0.7, 0.75, 0.76];
const BOUNCE = [1, 1.134, 1.217, 1.208, 1.2, 1.078, 0.935, 0.935, 0.95, 0.967, 1.004, 1.0004, 1];
const DOT_T = [0.48, 0.5, 0.55, 0.6, 0.65, 0.68, 0.7, 0.75, 0.8, 0.84];
const DOT = [0, 0.525, 1.271, 1.426, 1.334, 1.3, 1.154, 0.982, 0.982, 1];
// Figma clears the ring and dot on the loop's last frame; 120 ms softens it
const OUT_T = [0.94, 1];
// The draw-on is exactly (1 − cos πx) / 2 in Figma's keyframes
const DRAW_EASE = Easing.inOut(Easing.sin);

interface StoriesNewIconProps {
  // `animate`: 3 loops each time the home comes into view, then rests
  state: 'animate' | 'static';
}

/**
 * «القصص» with new stories (Figma 11618:24844): a green ring draws round the
 * dashed circle, the circle swells into it and settles, and a dot pops at
 * the top right. Green dot on the first loop, navy after. Everything runs
 * on the UI thread off one clock (`p`: 0 → 2.85, loop = ⌊p⌋, t = p − ⌊p⌋),
 * so the layers can never drift apart. Pauses off screen and in the
 * background; Reduce Motion shows the finished frame.
 */
export default function StoriesNewIcon({ state }: StoriesNewIconProps) {
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const gradientId = `stories-ring-${useId().replace(/:/g, '')}`;
  const p = useSharedValue(state === 'animate' && !reduced ? 0 : REST);

  // Each return to the app replays it, as a return to the home does
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);

  const play = state === 'animate' && !reduced && focused && active;
  useEffect(() => {
    if (!play) {
      cancelAnimation(p);
      // Off screen: hold the finished frame, ready for the next replay
      p.value = REST;
      return;
    }
    p.value = 0;
    p.value = withTiming(REST, { duration: REST * LOOP_MS, easing: Easing.linear });
    return () => cancelAnimation(p);
  }, [play, p]);

  const ringProps = useAnimatedProps(() => {
    const t = p.value - Math.floor(p.value);
    const drawn = DRAW_EASE(interpolate(t, DRAW_T, [0, 1], Extrapolation.CLAMP));
    const out = interpolate(t, OUT_T, [1, 0], Extrapolation.CLAMP);
    return {
      strokeDashoffset: CIRCUMFERENCE * (1 - drawn),
      // Figma hides it before the first frame (a round cap shows a dot)
      strokeOpacity: drawn <= 0 ? 0 : out,
    };
  });

  const dashedStyle = useAnimatedStyle(() => {
    const loop = Math.floor(p.value);
    const t = p.value - loop;
    // Each loop carries on from the last one's 72°, so no jump
    const spin = loop * 72 + interpolate(t, SPIN_T, SPIN_DEG, Extrapolation.CLAMP);
    return {
      transform: [
        { scale: interpolate(t, BOUNCE_T, BOUNCE, Extrapolation.CLAMP) },
        { rotate: `${spin}deg` },
      ],
    };
  });

  const dotStyle = useAnimatedStyle(() => {
    const loop = Math.floor(p.value);
    const t = p.value - loop;
    const scale =
      interpolate(t, DOT_T, DOT, Extrapolation.CLAMP) *
      interpolate(t, OUT_T, [1, 0], Extrapolation.CLAMP);
    return { transform: [{ scale }] };
  });
  const dotFillStyle = useAnimatedStyle(() => ({
    backgroundColor: Math.floor(p.value) === 0 ? GREEN : NAVY,
  }));

  return (
    <View
      testID="stories-new-icon"
      accessibilityLabel={t('stories.newStories')}
      // Figma's layout is physical (the dot top right); kept left to right
      style={{ width: SIZE, height: SIZE, direction: 'ltr', overflow: 'visible' }}
    >
      <Svg
        width={RING_BOX}
        height={RING_BOX}
        style={{ position: 'absolute', left: -1, top: -1 }}
      >
        <Defs>
          {/* Figma's diagonal: green at the bottom left, lime at the top right */}
          <LinearGradient
            id={gradientId}
            x1={C - R}
            y1={C + R}
            x2={C + R}
            y2={C - R}
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0" stopColor={GREEN} />
            <Stop offset="1" stopColor={LIME} />
          </LinearGradient>
        </Defs>
        <AnimatedPath
          d={RING}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={1.65}
          strokeLinecap="round"
          strokeDasharray={[CIRCUMFERENCE, CIRCUMFERENCE]}
          animatedProps={ringProps}
        />
      </Svg>
      {/* The dashed circle, 12pt in the middle (11629:29182) */}
      <Animated.View
        style={[{ position: 'absolute', left: 3, top: 3, width: 12, height: 12 }, dashedStyle]}
      >
        <Image
          source={require('@/assets/icons/home/topbar/stories-dashed.svg')}
          // The asset carries the stroke's half-width round its 12pt circle
          style={{ position: 'absolute', left: -0.525, top: -0.525, width: 13.05, height: 13.05 }}
          contentFit="contain"
        />
      </Animated.View>
      {/* The dot (11629:29205): 5.1pt at (12.83, 0.07), white 0.975 stroke
          centred on its edge, so 6.075 across. A white disc round a
          coloured one: a view's own border lets the fill bleed through its
          edge as a dark fringe on iOS while the dot is scaled up */}
      <Animated.View
        testID="stories-new-dot"
        style={[
          {
            position: 'absolute',
            left: 12.825 - 0.4875,
            top: 0.075 - 0.4875,
            width: 6.075,
            height: 6.075,
            borderRadius: 3.0375,
            backgroundColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
          },
          dotStyle,
        ]}
      >
        <Animated.View
          style={[{ width: 4.125, height: 4.125, borderRadius: 2.0625 }, dotFillStyle]}
        />
      </Animated.View>
    </View>
  );
}
