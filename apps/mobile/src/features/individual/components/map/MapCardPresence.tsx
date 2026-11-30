import { type ReactNode,useEffect, useRef, useState } from 'react';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { CARD_SLIDE, POP_SPRING } from '@/features/individual/components/map/mapMotion';

interface Props {
  visible: boolean;
  // Another card in the same place (a different pin): a small bump
  contentKey?: string;
  children: ReactNode;
  testID?: string;
}

/**
 * Slides its card up from the bottom and, when `visible` turns false, keeps
 * the last card on screen while it slides away. Reduce Motion: no slide.
 */
export default function MapCardPresence({ visible, contentKey, children, testID }: Props) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  // The exit needs the card that was showing, not whatever the parent has now
  const lastChildren = useRef(children);
  if (visible) lastChildren.current = children;

  const progress = useSharedValue(reduced ? 1 : 0);
  const bump = useSharedValue(0);
  const lastKey = useRef(contentKey);

  useEffect(() => {
    if (reduced) {
      setMounted(visible);
      progress.value = 1;
      return;
    }
    if (visible) {
      setMounted(true);
      progress.value = withTiming(1, {
        duration: CARD_SLIDE.inMs,
        easing: Easing.out(Easing.cubic),
      });
    } else {
      progress.value = withTiming(
        0,
        { duration: CARD_SLIDE.outMs, easing: Easing.in(Easing.cubic) },
        (finished) => {
          'worklet';
          if (finished) runOnJS(setMounted)(false);
        },
      );
    }
  }, [visible, reduced, progress]);

  useEffect(() => {
    if (visible && !reduced && lastKey.current !== contentKey) {
      bump.value = withSequence(withTiming(10, { duration: 80 }), withSpring(0, POP_SPRING));
    }
    lastKey.current = contentKey;
  }, [contentKey, visible, reduced, bump]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * CARD_SLIDE.offset + bump.value }],
  }));

  if (!mounted && !visible) return null;

  return (
    <Animated.View testID={testID} pointerEvents="box-none" style={style}>
      {lastChildren.current}
    </Animated.View>
  );
}
