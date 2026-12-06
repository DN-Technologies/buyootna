import { type ReactNode,useEffect, useRef } from 'react';
import { Animated, BackHandler, Pressable, Text, View } from 'react-native';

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
  // dark: over a story (WhatsApp style); light: on the app's white pages, in
  // its own colours (owner: the dark card didn't fit a profile)
  tone?: 'dark' | 'light';
}

export const MENU_RED = '#FF6B6B';
// The app's red and text, for the light menu
export const MENU_RED_LIGHT = '#D12121';
export const MENU_TEXT_LIGHT = '#111111';

/**
 * The story's ⋮ menu, WhatsApp style: a small dark card right under ⋮, over
 * the paused story; a tap outside (or back) closes it. Drawn inside the
 * viewer — the app's alert opened behind the full-screen story and only
 * showed once it closed (QA).
 */
export default function StoryOptionsMenu({
  visible,
  top,
  items,
  onClose,
  tone = 'dark',
}: StoryOptionsMenuProps) {
  const light = tone === 'light';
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
        accessibilityLabel="إغلاق القائمة"
        onPress={onClose}
        className={`absolute inset-0 ${light ? 'bg-black/20' : 'bg-black/30'}`}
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
          ...(light
            ? {
                shadowColor: '#000000',
                shadowOpacity: 0.12,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 6 },
                elevation: 8,
              }
            : {}),
          transform: [
            { scale: fade.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
          ],
        }}
        className={
          light
            ? 'rounded-[18px] border border-[#ECECEC] bg-white py-1.5'
            : 'overflow-hidden rounded-[18px] border border-white/10 bg-[#2B2B2E]/95 py-1.5'
        }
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
            className={`h-[52px] flex-row items-center gap-3 px-4 ${light ? 'active:bg-[#F1F5F9]' : 'active:bg-white/10'}`}
          >
            {/* The icon in a box as tall as the text's line, both centred:
                Cairo's tall line box put the words off the icon (owner) */}
            <View className="size-[24px] items-center justify-center">{item.icon}</View>
            <Text
              numberOfLines={1}
              className="flex-1 font-cairo-medium text-[16px]"
              style={{
                color: item.destructive
                  ? light
                    ? MENU_RED_LIGHT
                    : MENU_RED
                  : light
                    ? MENU_TEXT_LIGHT
                    : '#FFFFFF',
                writingDirection: 'rtl',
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
