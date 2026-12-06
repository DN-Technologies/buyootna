import { Feather } from '@expo/vector-icons';
import { useCallback, useRef, useState } from 'react';
import { Modal, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import StoryOptionsMenu, {
  MENU_RED_LIGHT,
  type StoryMenuItem,
} from '@/features/stories/components/StoryOptionsMenu';

// The app's navy, for the menu's icons
const ICON_NAVY = '#15304D';

export interface ProfileOption {
  key: string;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  destructive?: boolean;
  onPress: () => void;
}

interface ProfileOptionsButtonProps {
  options: ProfileOption[];
}

/**
 * A profile's ⋮ and its menu, drawn the way the story's ⋮ menu is: a small
 * card right under ⋮, closed by a tap outside or back (QA: the centred
 * alert with full-width buttons didn't match the story's). In the app's
 * colours: a white card, navy icons, red for report and block (owner: the
 * story's dark card didn't fit a white page).
 */
export default function ProfileOptionsButton({
  options,
}: ProfileOptionsButtonProps) {
  const anchor = useRef<View>(null);
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  // Under ⋮: estimated from its layout (the bar sits under the safe area),
  // then measured on screen when opened
  const [layoutTop, setLayoutTop] = useState(insets.top + 56);
  const [top, setTop] = useState<number | null>(null);
  const menuTop = top ?? layoutTop;
  // The chosen action runs once the menu's modal is gone: iOS won't show
  // the share sheet (or another modal) while one is still closing
  const pending = useRef<(() => void) | null>(null);
  const runPending = useCallback(() => {
    const action = pending.current;
    pending.current = null;
    action?.();
  }, []);
  const close = useCallback(() => setOpen(false), []);

  const show = () => {
    setOpen(true);
    anchor.current?.measureInWindow?.((_x, y, _w, height) => {
      if (Number.isFinite(y) && height > 0) setTop(y + height + 4);
    });
  };

  const items: StoryMenuItem[] = options.map((option) => {
    const color = option.destructive ? MENU_RED_LIGHT : ICON_NAVY;
    return {
      key: option.key,
      label: option.label,
      destructive: option.destructive,
      icon: <Feather name={option.icon} size={20} color={color} />,
      // The menu closes first, then calls this: onDismiss runs it, the
      // timer is the fallback if onDismiss never fires (runs once either way)
      onPress: () => {
        pending.current = option.onPress;
        setTimeout(runPending, 400);
      },
    };
  });

  return (
    <>
      <View
        ref={anchor}
        collapsable={false}
        onLayout={(e) => {
          const { y, height } = e.nativeEvent.layout;
          setLayoutTop(insets.top + y + height + 4);
        }}
      >
        <TouchableOpacity
          activeOpacity={0.7}
          testID="profile-options"
          accessibilityLabel="خيارات"
          onPress={show}
          className="h-9 w-9 items-center justify-center rounded-full"
        >
          <Feather name="more-vertical" size={20} color="#111111" />
        </TouchableOpacity>
      </View>
      <Modal
        visible={open}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={close}
        onDismiss={runPending}
      >
        <StoryOptionsMenu
          visible={open}
          top={menuTop}
          items={items}
          onClose={close}
          tone="light"
        />
      </Modal>
    </>
  );
}
