import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';

interface ArchivedRowProps {
  // Archived chats with something unread
  unreadChats: number;
  onPress: () => void;
}

/** «المؤرشفة», first on the chats list while something is archived. */
export default function ArchivedRow({ unreadChats, onPress }: ArchivedRowProps) {
  return (
    <TouchableOpacity
      testID="chat-archived-row"
      accessibilityRole="button"
      activeOpacity={0.7}
      onPress={onPress}
      className="mb-3 h-11 flex-row items-center justify-between px-3"
    >
      <View className="flex-row items-center" style={{ gap: 10 }}>
        <View className="w-11 items-center">
          <Feather name="archive" size={18} color="#15304D" />
        </View>
        <Text className="font-cairo-semibold text-[14px] text-[#111111]">
          {t('officeApp.ads.archived')}
        </Text>
      </View>
      {unreadChats > 0 && (
        // Grey, unlike a chat's green badge: nothing here asks for attention
        <Text
          testID="chat-archived-unread"
          className="font-cairo-semibold text-[13px] text-[#A4A4A4]"
        >
          {unreadChats > 99 ? '99+' : unreadChats}
        </Text>
      )}
    </TouchableOpacity>
  );
}
