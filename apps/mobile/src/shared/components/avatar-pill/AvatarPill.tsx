import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { type RefObject, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS } from 'react-native-reanimated';

import { notchItems } from '@/shared/components/business-hub/hubItems';
import PulseQuickView from '@/shared/components/pulse/PulseQuickView';
import { usePulse } from '@/shared/components/pulse/usePulse';
import { FLOATING } from '@/shared/components/ui/floating';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { LAYOUT_DIR } from '@/shared/utils/rtlText';

import { GOLD, PILL_PADDING } from './constants';
import PillActions from './PillActions';
import PillChevron from './PillChevron';
import PillGap, { pillGapState } from './PillGap';
import PillPhoto from './PillPhoto';
import { useHomeBadges } from './useHomeBadges';
import { usePhotoTaps } from './usePhotoTaps';
import { usePillMotion } from './usePillMotion';
import { useQuickViewAnchor } from './useQuickViewAnchor';

export { timeOfDayGlyph } from './timeOfDay';

interface AvatarPillProps {
  // Closed (whatever it shows) and open; HomeBar decides both
  width: number;
  openWidth: number;
  // Signed out: asks to sign in instead of opening (the individual home;
  // the company and office homes are always signed in)
  authSheetRef?: RefObject<BottomSheetModal | null>;
  // A double tap on the photo: the profile switcher
  onSwitchProfile: () => void;
  // Opening or closing (the bar makes room for it)
  onOpenChange?: (open: boolean) => void;
  // «مركز العمل» is on: the notch keeps only good news (business-hub)
  businessHub?: boolean;
}

/**
 * The home's avatar pill (Figma 9305:76786 closed, 9297:76305 open): the
 * profile photo with what's unread, or what's going on (the notch). A tap
 * or a sideways swipe opens it to the chats and notifications icons; ›
 * closes it. Its parts are in ./avatar-pill.
 */
export default function AvatarPill({
  width,
  openWidth,
  authSheetRef,
  onSwitchProfile,
  onOpenChange,
  businessHub = false,
}: AvatarPillProps) {
  const token = useAuthStore((s) => s.token);
  const { avatarUrl, activeIdentity } = useIdentity();
  const { notifications, chats } = useHomeBadges();
  const pulse = notchItems(usePulse(), businessHub);
  const [open, setOpen] = useState(false);
  const [quickView, setQuickView] = useState(false);
  const { pillRef, anchor, measure } = useQuickViewAnchor();

  const unread = notifications + chats;
  const gap = pillGapState(!!token, unread, pulse);
  const { pillStyle, actionsStyle, chevronStyle, gapStyle } = usePillMotion({
    open,
    unread: unread > 0,
    width,
    openWidth,
  });

  const toggle = (next: boolean) => {
    if (!token) {
      authSheetRef?.current?.present();
      return;
    }
    setOpen(next);
    onOpenChange?.(next);
  };

  const onPhotoPress = usePhotoTaps(
    () => toggle(!open),
    () => (token ? onSwitchProfile() : authSheetRef?.current?.present()),
  );

  // The pill grows away from the photo, so a swipe that way opens it: left
  // in Arabic, right in English
  const swipe = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .onEnd((e) => {
      if (Math.abs(e.translationX) < 24) return;
      runOnJS(toggle)(LAYOUT_DIR === 'rtl' ? e.translationX < 0 : e.translationX > 0);
    });

  return (
    <>
      <GestureDetector gesture={swipe}>
        <Animated.View
          ref={pillRef}
          onLayout={measure}
          testID="avatar-pill"
          className="h-full flex-row items-center rounded-full"
          style={[
            { borderWidth: 0.5, borderColor: GOLD, padding: PILL_PADDING },
            FLOATING,
            pillStyle,
          ]}
        >
          <PillPhoto
            avatarUrl={token ? avatarUrl : null}
            type={token ? activeIdentity?.type : 'INDIVIDUAL'}
            open={open}
            onPress={onPhotoPress}
          />
          {/* What's new while closed, the icons while open */}
          <View className="h-full flex-1" style={{ marginStart: 4 }}>
            <PillGap
              state={gap}
              unread={unread}
              pulse={pulse}
              open={open}
              quickViewOpen={quickView}
              fadeStyle={gapStyle}
              onOpenQuickView={() => {
                measure();
                setQuickView(true);
              }}
            />
            <PillActions
              open={open}
              fadeStyle={actionsStyle}
              chatsUnread={chats > 0}
              notificationsUnread={notifications > 0}
            />
          </View>
          <PillChevron
            open={open}
            chevronStyle={chevronStyle}
            onPress={() => toggle(!open)}
          />
        </Animated.View>
      </GestureDetector>

      <PulseQuickView
        visible={quickView}
        items={pulse}
        anchor={anchor}
        onClose={() => setQuickView(false)}
      />
    </>
  );
}
