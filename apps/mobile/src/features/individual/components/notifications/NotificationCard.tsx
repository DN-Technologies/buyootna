import { Feather } from '@expo/vector-icons';
import {
  GestureResponderEvent,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AppNotification } from '@/shared/api/notifications.service';
import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

import NotificationDotsIcon from './icons/NotificationDotsIcon';
import NotificationHomeIcon from './icons/NotificationHomeIcon';
import NotificationReceiptIcon from './icons/NotificationReceiptIcon';

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (diffInSeconds < 60) {
    return t('activity.notifications.now');
  }
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes === 1) {
    return t('activity.notifications.minutesAgo', { count: 1 });
  }
  if (diffInMinutes === 2) {
    return t('activity.notifications.minutesAgo', { count: 2 });
  }
  if (diffInMinutes < 60) {
    return t('activity.notifications.minutesAgo', { count: diffInMinutes });
  }
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours === 1) {
    return t('activity.notifications.hoursAgo', { count: 1 });
  }
  if (diffInHours === 2) {
    return t('activity.notifications.hoursAgo', { count: 2 });
  }
  if (diffInHours < 24) {
    return t('activity.notifications.hoursAgo', { count: diffInHours });
  }
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) {
    return t('activity.notifications.daysAgo', { count: 1 });
  }
  if (diffInDays === 2) {
    return t('activity.notifications.daysAgo', { count: 2 });
  }
  if (diffInDays < 30) {
    return t('activity.notifications.daysAgo', { count: diffInDays });
  }
  return latinDigits(date.toLocaleDateString('ar-KW-u-nu-latn', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }));
}

interface NotificationCardProps {
  notification: AppNotification;
  onPress: (notification: AppNotification) => void;
  onMenuPress: (
    notification: AppNotification,
    event: GestureResponderEvent,
  ) => void;
}

export default function NotificationCard({
  notification,
  onPress,
  onMenuPress,
}: NotificationCardProps) {
  // Invoices by their type, so the icon stays in any language. Other types
  // keep the check on their stored Arabic wording (admins' messages are
  // never translated); alert matches are always about a listing.
  const isInvoice =
    notification.type === 'SERVICE_INVOICE' ||
    (notification.type !== 'ALERT_MATCH' &&
      // i18n-ok: matches the stored Arabic wording, not shown
      (notification.title?.includes('فاتورة') ||
        // i18n-ok: matches the stored Arabic wording, not shown
        notification.body?.includes('فاتورة') ||
        // i18n-ok: matches the stored Arabic wording, not shown
        notification.title?.includes('دفع')));

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress(notification)}
      className={`flex-row items-start justify-between rounded-[8px] p-4 ${
        notification.isRead
          ? 'border border-[#EBECEE] bg-white'
          : 'bg-[#F5F7F9]'
      }`}
    >
      {/* Right: Category Icon */}
      <View className="mt-0.5 size-[26px] items-center justify-center">
        {notification.type === 'NEW_DEVICE_LOGIN' ? (
          <Feather
            name="shield"
            size={22}
            color="#111111"
            testID="notification-security-icon"
          />
        ) : isInvoice ? (
          <NotificationReceiptIcon size={22} color="#111111" />
        ) : (
          <NotificationHomeIcon size={24} color="#111111" />
        )}
      </View>

      {/* Center: Title, Body, Timestamp */}
      <View className="px-3 flex-1 items-start">
        <Text
          className="font-cairo-semibold text-[14px] leading-[22px] tracking-[0.28px] text-[#111111]"
          style={CONTENT_TEXT}
        >
          {notification.title}
        </Text>
        {!!notification.body && (
          <Text
            className="mt-1 font-cairo text-[13px] leading-[20px] text-[#6B6A6A]"
            style={CONTENT_TEXT}
          >
            {notification.body}
          </Text>
        )}
        <Text
          className="mt-2 font-cairo-medium text-[12px] leading-[18px] text-[#6B6A6A]"
          style={TEXT_DIR}
        >
          {formatRelativeTime(notification.createdAt)}
        </Text>
      </View>


      {/* Left: Options Menu ⋮ Button */}
      <TouchableOpacity
        activeOpacity={0.6}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        onPress={(e) => onMenuPress(notification, e)}
        className="size-6 justify-center pt-0.5"
        accessibilityLabel={t('activity.notifications.options')}
      >
        <NotificationDotsIcon size={20} color="#111111" />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}
