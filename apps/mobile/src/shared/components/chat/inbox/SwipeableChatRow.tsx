import { Feather } from '@expo/vector-icons';
import { type ReactNode, useEffect, useRef } from 'react';
import { I18nManager, Text, TouchableOpacity } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

const ACTION_WIDTH = 88;

// One row open at a time, as in WhatsApp
let openRow: SwipeableMethods | null = null;

interface SwipeableChatRowProps {
  id: string;
  label: string;
  onAction: () => void;
  children: ReactNode;
}

/**
 * A chat row that slides to show one action, «أرشفة» or «إلغاء الأرشفة», at
 * the end of the row: the left in Arabic. That also keeps clear of the
 * swipe-back, which starts from the other edge.
 */
export default function SwipeableChatRow({
  id,
  label,
  onAction,
  children,
}: SwipeableChatRowProps) {
  const row = useRef<SwipeableMethods>(null);

  // The list reuses rows: another chat's must not start open
  useEffect(() => {
    row.current?.reset();
  }, [id]);

  const action = () => (
    <TouchableOpacity
      testID={`chat-swipe-action-${id}`}
      accessibilityRole="button"
      activeOpacity={0.8}
      onPress={() => {
        row.current?.close();
        onAction();
      }}
      className="items-center justify-center gap-1 rounded-[10px] bg-[#15304D]"
      style={{ width: ACTION_WIDTH }}
    >
      <Feather name="archive" size={18} color="#FFFFFF" />
      <Text className="text-center font-cairo-semibold text-[12px] text-white">
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <ReanimatedSwipeable
      ref={row}
      friction={1.5}
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={I18nManager.isRTL ? action : undefined}
      renderRightActions={I18nManager.isRTL ? undefined : action}
      onSwipeableWillOpen={() => {
        if (openRow && openRow !== row.current) openRow.close();
        openRow = row.current;
      }}
    >
      {children}
    </ReanimatedSwipeable>
  );
}
