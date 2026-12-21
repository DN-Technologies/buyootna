import {
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppNotification } from '@/shared/api/notifications.service';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface NotificationOptionsMenuProps {
  visible: boolean;
  notification: AppNotification | null;
  anchorY?: number;
  onClose: () => void;
  onMarkAsRead: (notification: AppNotification) => void;
  onDelete: (notification: AppNotification) => void;
}

export default function NotificationOptionsMenu({
  visible,
  notification,
  anchorY = 180,
  onClose,
  onMarkAsRead,
  onDelete,
}: NotificationOptionsMenuProps) {
  if (!visible || !notification) return null;

  const screenHeight = Dimensions.get('window').height;
  // Keep dropdown within screen bounds
  const top = Math.min(Math.max(anchorY, 100), screenHeight - 160);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      {/* The whole screen closes it (QA: this layer had no size, so outside
          taps — back included — hit the modal and did nothing) */}
      <Pressable
        testID="notification-menu-backdrop"
        accessibilityLabel={t('activity.closeMenu')}
        onPress={onClose}
        style={StyleSheet.absoluteFill}
        className="bg-black/10"
      >
        {/* Taps on the menu's own padding don't close it */}
        <View
          testID="notification-menu"
          onStartShouldSetResponder={() => true}
          style={{ top, right: 40 }}
          className="absolute w-[180px] rounded-[6px] bg-white p-3 shadow-lg"
        >
          {/* Mark as read option */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              onClose();
              onMarkAsRead(notification);
            }}
            className="w-full py-2"
          >
            <Text
              className="font-cairo text-[14px] text-[#111111]"
              style={TEXT_DIR}
            >
              {notification.isRead ? t('activity.notifications.markUnread') : t('activity.notifications.markRead')}
            </Text>
          </TouchableOpacity>

          {/* Delete option */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              onClose();
              onDelete(notification);
            }}
            className="w-full py-2"
          >
            <Text
              className="font-cairo text-[14px] text-[#9C1E28]"
              style={TEXT_DIR}
            >
              {t('more.delete.delete')}
            </Text>
          </TouchableOpacity>
        </View>
      </Pressable>
    </Modal>
  );
}
