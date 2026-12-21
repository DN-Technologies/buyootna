import { type ReactNode, useEffect, useRef } from 'react';
import {
  Animated,
  BackHandler,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

export interface ProfileMenuItem {
  key: string;
  label: string;
  icon: ReactNode;
  // Report and block: in red
  destructive?: boolean;
  onPress: () => void;
}

interface ProfileOptionsMenuProps {
  visible: boolean;
  // Just under the profile's ⋮
  top: number;
  items: ProfileMenuItem[];
  onClose: () => void;
}

// The app's red and text
export const PROFILE_MENU_RED = '#D12121';
const PROFILE_MENU_TEXT = '#111111';

/**
 * A company's, office's or user's profile ⋮ menu: a small white card right
 * under ⋮, closed by a tap outside or back. Its own component, not the
 * story's dark one (owner): labels are always whole — 14px, the card as
 * wide as its longest one, wrapping rather than «…» (QA: «مشاركة الملف
 * الشخ…»).
 */
export default function ProfileOptionsMenu({
  visible,
  top,
  items,
  onClose,
}: ProfileOptionsMenuProps) {
  const fade = useRef(new Animated.Value(0)).current;
  // Never past the screen's edges
  const { width: screenWidth } = useWindowDimensions();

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
    <View className="absolute inset-0" testID="profile-menu-layer">
      <Pressable
        testID="profile-menu-backdrop"
        accessibilityLabel={t('profile.closeMenu')}
        onPress={onClose}
        className="absolute inset-0 bg-black/20"
      />
      <Animated.View
        testID="profile-menu"
        accessibilityRole="menu"
        // Under forced RTL `right` is the screen's left, where ⋮ is
        style={{
          position: 'absolute',
          top,
          right: 12,
          minWidth: 200,
          maxWidth: screenWidth - 24,
          opacity: fade,
          shadowColor: '#000000',
          shadowOpacity: 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
          transform: [
            { scale: fade.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
          ],
        }}
        className="rounded-[18px] border border-[#ECECEC] bg-white py-1.5"
      >
        {items.map((item) => (
          <Pressable
            key={item.key}
            testID={`profile-menu-${item.key}`}
            accessibilityRole="menuitem"
            onPress={() => {
              onClose();
              item.onPress();
            }}
            className="min-h-[48px] flex-row items-center gap-3 px-4 py-2 active:bg-[#F1F5F9]"
          >
            {/* The icon in a box as tall as the text's line, both centred:
                Cairo's tall line box put the words off the icon (owner) */}
            <View className="size-[24px] items-center justify-center">{item.icon}</View>
            <Text
              className="shrink font-cairo-medium"
              style={{
                fontSize: 14,
                color: item.destructive ? PROFILE_MENU_RED : PROFILE_MENU_TEXT,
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
