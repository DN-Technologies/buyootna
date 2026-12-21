import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { type ReactNode, type RefObject, useEffect, useState } from 'react';
import { type LayoutChangeEvent, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import AvatarPill from '@/shared/components/avatar-pill/AvatarPill';
import { IOS_SPRING } from '@/shared/components/ui/SlidingSegment';

import { BAR_HEIGHT, homeBarLayout } from './layout';

// The homes' side margins, for the first frame (before the bar is measured)
const SCREEN_MARGINS = 32;

interface HomeBarProps {
  // Signed out: asks to sign in instead of opening the pill
  authSheetRef?: RefObject<BottomSheetModal | null>;
  // A double tap on the photo: the profile switcher
  onSwitchProfile: () => void;
  // Between the two sides (CENTRE_SIZE wide); without one its place stays free.
  // A function is told whether the pill is open
  centre?: ReactNode | ((pillOpen: boolean) => ReactNode);
  // «مركز العمل» is in the middle: the pill's notch keeps only good news,
  // and the open pill hides the centre on a tablet too (never both open)
  businessHub?: boolean;
  // The home's two-way switch; it fills its side
  modeSwitch: ReactNode;
}

/**
 * The top bar of all three homes: the avatar pill on the right and the mode
 * switch on the left, equally wide, with the centre exactly between them.
 * Opening the pill fades the centre out where there's no room for both.
 */
export default function HomeBar({
  authSheetRef,
  onSwitchProfile,
  centre,
  modeSwitch,
  businessHub = false,
}: HomeBarProps) {
  const { width: screenWidth } = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  const [pillOpen, setPillOpen] = useState(false);
  const { side, pillOpen: openWidth, hidesCentre } = homeBarLayout(
    measured || screenWidth - SCREEN_MARGINS,
  );
  const hidden = pillOpen && (hidesCentre || businessHub);

  const shown = useSharedValue(1);
  useEffect(() => {
    shown.value = withSpring(hidden ? 0 : 1, IOS_SPRING);
  }, [hidden, shown]);
  const centreStyle = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ scale: 0.6 + 0.4 * shown.value }],
  }));

  return (
    <View
      testID="home-bar"
      className="flex-row items-center"
      style={{ height: BAR_HEIGHT }}
      onLayout={(e: LayoutChangeEvent) => setMeasured(e.nativeEvent.layout.width)}
    >
      <AvatarPill
        width={side}
        openWidth={openWidth}
        authSheetRef={authSheetRef}
        onSwitchProfile={onSwitchProfile}
        onOpenChange={setPillOpen}
        businessHub={businessHub}
      />
      {/* Takes what the sides leave, so it narrows as the pill opens */}
      <View className="flex-1 items-center">
        <Animated.View
          testID="home-bar-centre"
          pointerEvents={hidden ? 'none' : 'auto'}
          accessibilityElementsHidden={hidden}
          importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
          style={centreStyle}
        >
          {typeof centre === 'function' ? centre(pillOpen) : centre}
        </Animated.View>
      </View>
      <View testID="home-bar-switch" style={{ width: side }}>
        {modeSwitch}
      </View>
    </View>
  );
}
