import { TouchableOpacity, View } from 'react-native';

import { SendIcon } from '@/assets/icons/chat';
import { t } from '@/shared/i18n';
import { MIRROR_IN_RTL } from '@/shared/utils/rtlText';

interface SendButtonProps {
  hasText: boolean;
  disabled: boolean;
  onPress: () => void;
}

export default function SendButton({
  hasText,
  disabled,
  onPress,
}: SendButtonProps) {
  return (
    <TouchableOpacity
      testID="chat-send-button"
      accessibilityLabel={t('chat.send')}
      onPress={onPress}
      disabled={disabled}
      className="h-8 w-8 items-center justify-center"
    >
      {/* The asset points right; under RTL the plane flies left */}
      <View className="relative -top-[7px]" style={MIRROR_IN_RTL}>
        <SendIcon color={hasText && !disabled ? '#15304D' : '#94A3B8'} />
      </View>
    </TouchableOpacity>
  );
}
