import { type ReactNode,useEffect, useRef } from 'react';
import { Animated, BackHandler, Pressable, Text, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

export interface StoryMenuItem {
  key: string;
  label: string;
  icon: ReactNode;
  // Red, like WhatsApp's «Report»
  destructive?: boolean;
  onPress: () => void;
}

interface StoryOptionsMenuProps {
  visible: boolean;
  // Just under the header's ⋮
  top: number;
  items: StoryMenuItem[];
  onClose: () => void;
}

export const MENU_RED = '#FF6B6B';

/**
 * The story's ⋮ menu, WhatsApp style: a small dark card right under ⋮, over
 * the paused story; a tap outside (or back) closes it. Drawn inside the
 * viewer — the app's alert opened behind the full-screen story and only
 * showed once it closed (QA). Profiles have their own white menu
 * (shared/components/profile/ProfileOptionsMenu).
 */
export default function StoryOptionsMenu({
  visible,
  top,
  items,
  onClose,
}: StoryOptionsMenuProps) {
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 150, useNativeDriver: true }).start();
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, fade, onClose]);

  if (!visible) return null;

  return (
    <View className="absolute inset-0" testID="story-menu-layer">
      <Pressable
        testID="story-menu-backdrop"
        accessibilityLabel={t('stories.closeMenu')}
        onPress={onClose}
        className="absolute inset-0 bg-black/30"
      />
      <Animated.View
        testID="story-menu"
        accessibilityRole="menu"
        // Under forced RTL `right` is the screen's left, where ⋮ is
        style={{
          position: 'absolute',
          top,
          right: 12,
          minWidth: 220,
          opacity: fade,
          transform: [
            { scale: fade.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
          ],
        }}
        className="overflow-hidden rounded-[18px] border border-white/10 bg-[#2B2B2E]/95 py-1.5"
      >
        {items.map((item) => (
          <Pressable
            key={item.key}
            testID={`story-menu-${item.key}`}
            accessibilityRole="menuitem"
            onPress={() => {
              onClose();
              item.onPress();
            }}
            className="h-[52px] flex-row items-center gap-3 px-4 active:bg-white/10"
          >
            {/* The icon in a box as tall as the text's line, both centred:
                Cairo's tall line box put the words off the icon (owner) */}
            <View className="size-[24px] items-center justify-center">{item.icon}</View>
            <Text
              numberOfLines={1}
              className="flex-1 font-cairo-medium text-[16px]"
              style={{
                color: item.destructive ? MENU_RED : '#FFFFFF',
                ...TEXT_DIR,
                lineHeight: 24,
                includeFontPadding: false,
                textAlignVertical: 'center',
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </Animated.View>
    </View>
  );
}
