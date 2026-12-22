import { Feather } from '@expo/vector-icons';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ConversationSummary } from '@/shared/api/chat.service';
import { t } from '@/shared/i18n';

type Icon = 'archive' | 'check-circle' | 'user' | 'message-circle';

export interface ChatOption {
  key: string;
  label: string;
  icon: Icon;
  onPress: () => void;
}

interface ChatOptionsSheetProps {
  chat: ConversationSummary | null;
  options: ChatOption[];
  onClose: () => void;
}

/**
 * Long-press on a chat in the list, as in WhatsApp: the chat's name, then
 * what can be done with it (أرشفة / إلغاء الأرشفة، تحديد كمقروءة، عرض
 * الملف، فتح المحادثة). A tap on an option closes the sheet first.
 */
export default function ChatOptionsSheet({
  chat,
  options,
  onClose,
}: ChatOptionsSheetProps) {
  const insets = useSafeAreaInsets();
  if (!chat) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        testID="chat-options-backdrop"
        className="flex-1 justify-end bg-black/40"
        onPress={onClose}
      >
        <Pressable
          testID="chat-options-sheet"
          className="rounded-t-3xl bg-white px-5 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
        >
          <View className="mb-3 h-1 w-10 self-center rounded-full bg-[#CBD5E1]" />
          <Text
            numberOfLines={1}
            className="mb-2 text-center font-cairo-bold text-[15px] text-[#111111]"
          >
            {chat.otherUser?.name || t('chat.buyootnaUser')}
          </Text>
          {options.map((o) => (
            <TouchableOpacity
              key={o.key}
              testID={`chat-option-${o.key}`}
              accessibilityRole="button"
              activeOpacity={0.7}
              onPress={() => {
                onClose();
                o.onPress();
              }}
              className="flex-row items-center gap-3 border-b border-gray-100 py-3.5"
            >
              <Feather name={o.icon} size={18} color="#15304D" />
              <Text className="font-cairo-semibold text-[15px] text-[#111111]">
                {o.label}
              </Text>
            </TouchableOpacity>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
