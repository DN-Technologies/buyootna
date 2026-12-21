import { Image } from 'expo-image';
import type { ViewStyle } from 'react-native';
import { TouchableOpacity } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { t } from '@/shared/i18n';
import { MIRROR_IN_LTR } from '@/shared/utils/rtlText';
import { CHEVRON_WIDTH } from './constants';

interface PillChevronProps {
  open: boolean;
  // Its turn and its nudge, driven by the pill
  chevronStyle: AnimatedStyle<ViewStyle>;
  onPress: () => void;
}

/** ‹ opens the pill, › closes it. */
export default function PillChevron({ open, chevronStyle, onPress }: PillChevronProps) {
  return (
    <TouchableOpacity
      testID="avatar-pill-toggle"
      accessibilityRole="button"
      accessibilityLabel={open ? t('common.close') : t('common.open')}
      // Outwards: the icons are right beside it
      hitSlop={{ top: 4, bottom: 4, left: 10, right: 0 }}
      onPress={onPress}
      className="h-full items-center justify-center"
      style={{ width: CHEVRON_WIDTH }}
    >
      {/* Closed it points away from the photo (‹), open back at it (›) */}
      <Animated.View style={chevronStyle}>
        <Image
          source={require('@/assets/icons/home/topbar/chevron.svg')}
          style={{ width: 14, height: 14, ...MIRROR_IN_LTR }}
          contentFit="contain"
        />
      </Animated.View>
    </TouchableOpacity>
  );
}
