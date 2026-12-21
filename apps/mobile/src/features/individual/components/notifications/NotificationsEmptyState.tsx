import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import NotificationBellEmptyIcon from './icons/NotificationBellEmptyIcon';

interface NotificationsEmptyStateProps {
  onExplore?: () => void;
}

export default function NotificationsEmptyState({
  onExplore,
}: NotificationsEmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-6">
      {/* Icon + 0 Badge + Shadow */}
      <NotificationBellEmptyIcon />

      {/* Text Container */}
      <View className="mt-4 w-full items-center gap-2">
        <Text
          className="text-center font-cairo-bold text-[16px] text-[#111111]"
          style={TEXT_DIR}
        >
          {t('activity.notifications.emptyTitle')}
        </Text>
        <Text
          className="text-center font-cairo-semibold text-[14px] leading-[22px] tracking-[0.28px] text-[#6B6A6A]"
          style={TEXT_DIR}
        >
          {t('activity.notifications.emptyBody')}
        </Text>
      </View>

      {/* Action Button */}
      {onExplore && (
        <View className="mt-4 w-full">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onExplore}
            className="h-[44px] w-full items-center justify-center rounded-full bg-[#15304D] px-5"
          >
            <Text
              className="font-cairo-semibold text-[14px] tracking-[0.28px] text-white"
              style={TEXT_DIR}
            >
              {t('activity.exploreNow')}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
