import type { ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { PULSE_TONE_COLORS } from '@/shared/components/pulse/pulseItems';

import { NAVY } from './HubSection';
import { HUB_TEXT } from './strings';

const CARD_MAX_WIDTH = 340;
const SIDE = 16;

interface BusinessHubPanelProps {
  visible: boolean;
  // Just under the button, in window coordinates
  top: number;
  onClose: () => void;
  children: ReactNode;
}

/**
 * «مركز العمل» opened: a card under the bar, centred on its button, like the
 * pill's quick view (a light veil; a tap outside closes it). Its sections
 * scroll on a short screen.
 */
export default function BusinessHubPanel({
  visible,
  top,
  onClose,
  children,
}: BusinessHubPanelProps) {
  const { width, height } = useWindowDimensions();
  const cardWidth = Math.min(CARD_MAX_WIDTH, width - SIDE * 2);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable
        testID="business-hub-backdrop"
        accessibilityLabel={HUB_TEXT.close}
        className="flex-1"
        onPress={onClose}
      >
        <Animated.View
          entering={FadeIn.duration(200)}
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(21, 48, 77, 0.10)' }]}
        />
        <View className="absolute inset-x-0 items-center" style={{ top }}>
          <Animated.View
            testID="business-hub-panel"
            accessibilityViewIsModal
            // Taps on the card itself don't reach the backdrop
            onStartShouldSetResponder={() => true}
            className="overflow-hidden rounded-[24px] bg-white"
            style={{
              width: cardWidth,
              maxHeight: Math.max(240, height - top - 32),
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: PULSE_TONE_COLORS.gold,
              shadowColor: NAVY,
              shadowOpacity: 0.14,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 10 },
              elevation: 10,
            }}
          >
            <ScrollView bounces={false} contentContainerStyle={{ paddingBottom: 16 }}>
              <View className="flex-row items-center px-[16px] pt-[14px]" style={{ gap: 6 }}>
                <View
                  className="size-[7px] rounded-full"
                  style={{ backgroundColor: PULSE_TONE_COLORS.gold }}
                />
                <Text
                  accessibilityRole="header"
                  className="text-left font-cairo-bold text-[15px] leading-[25px] text-[#15304D]"
                >
                  {HUB_TEXT.title}
                </Text>
              </View>
              {children}
            </ScrollView>
          </Animated.View>
        </View>
      </Pressable>
    </Modal>
  );
}
