import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import type { ViewStyle } from 'react-native';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';

import ChatIcon from './ChatIcon';
import { ACTION_SIZE, ACTIONS_WIDTH, GOLD } from './constants';

interface PillActionsProps {
  open: boolean;
  // Fades in as the pill opens
  fadeStyle: AnimatedStyle<ViewStyle>;
  chatsUnread: boolean;
  notificationsUnread: boolean;
}

/**
 * The open pill's icons: chats and the bell, each with a red dot while it
 * has unread items. The middle clips the row while the pill grows, so the
 * chat (nearest the photo) shows first, then the bell.
 */
export default function PillActions({
  open,
  fadeStyle,
  chatsUnread,
  notificationsUnread,
}: PillActionsProps) {
  const router = useRouter();
  // Each profile type has its own chats list
  const identity = useAuthStore((s) => s.activeIdentity?.type);
  const chatsHref =
    identity === 'COMPANY'
      ? '/(company)/company-chats'
      : identity === 'OFFICE'
        ? '/(office)/office-chats'
        : '/chat';

  return (
    <Animated.View
      testID="avatar-pill-actions"
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      className="absolute inset-0 items-start justify-center overflow-hidden"
      style={fadeStyle}
    >
      <View className="flex-row items-center" style={{ width: ACTIONS_WIDTH }}>
        <TouchableOpacity
          testID="avatar-pill-chats"
          accessibilityRole="button"
          accessibilityLabel={t('avatarPill.chats')}
          onPress={() => router.push(chatsHref)}
          className="items-center justify-center"
          style={{ width: ACTION_SIZE, height: ACTION_SIZE }}
        >
          <ChatIcon dot={chatsUnread} />
        </TouchableOpacity>
        {/* Figma's divider (a 0.3pt gold line, 24 tall): drawn as a
            hairline, since the 0.3pt-high SVG turned upright rendered
            nothing */}
        <View
          style={{
            width: StyleSheet.hairlineWidth,
            height: 24.042,
            backgroundColor: GOLD,
          }}
        />
        <TouchableOpacity
          testID="avatar-pill-notifications"
          accessibilityRole="button"
          accessibilityLabel={t('avatarPill.notifications')}
          onPress={() => router.push('/notification-list')}
          className="items-center justify-center"
          style={{ width: ACTION_SIZE, height: ACTION_SIZE }}
        >
          <Image
            source={require('@/assets/icons/home/topbar/bell.svg')}
            style={{ width: 14.858, height: 15.575 }}
            contentFit="contain"
          />
          {notificationsUnread && (
            <Image
              testID="avatar-pill-notifications-dot"
              source={require('@/assets/icons/home/topbar/red-dot.svg')}
              // The app's RTL swaps left and right: this is Figma's
              // left 19.88 and top 11 in a 34pt box, 5 further in here
              style={{
                position: 'absolute',
                right: 24.88,
                top: 16,
                width: 6,
                height: 6,
              }}
              contentFit="contain"
            />
          )}
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}
