import { Image } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { MIRROR_IN_RTL } from '@/shared/utils/rtlText';

interface InboxHeaderProps {
  title?: string;
  onBack?: () => void;
}

/** The title, with back on the right when it's a pushed screen. */
export default function InboxHeader({
  title = t('chat.inbox.title'),
  onBack,
}: InboxHeaderProps) {
  return (
    <View className="h-[52px] flex-row items-center justify-between px-4 py-[6px]">
      {onBack ? (
        <TouchableOpacity
          testID="chat-inbox-back"
          accessibilityLabel={t('common.back')}
          onPress={onBack}
          className="h-8 w-8 items-center justify-center rounded-full"
        >
          {/* Figma flips the asset: it points right, back under RTL */}
          <Image
            source={require('@/assets/icons/chat/inbox/back.svg')}
            style={{ width: 20, height: 20, ...MIRROR_IN_RTL }}
          />
        </TouchableOpacity>
      ) : (
        <View className="h-8 w-8" />
      )}
      <Text className="flex-1 text-center font-cairo-semibold text-[18px] leading-[24px] text-[#111111]">
        {title}
      </Text>
      {/* Balances the back button so the title stays centred */}
      <View className="h-8 w-8" />
    </View>
  );
}
