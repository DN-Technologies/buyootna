import { Feather } from '@expo/vector-icons';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ConversationSummary } from '@/shared/api/chat.service';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface ArchiveChoiceSheetProps {
  // The chat to archive; null: closed
  chat: ConversationSummary | null;
  onArchive: (conversationId: string, onlyThisAd: boolean) => void;
  onClose: () => void;
}

/**
 * A company or office archiving a chat: the whole chat, or only for the ad
 * or request it is about, so a customer asking about another one isn't
 * missed.
 */
export default function ArchiveChoiceSheet({
  chat,
  onArchive,
  onClose,
}: ArchiveChoiceSheetProps) {
  const insets = useSafeAreaInsets();
  if (!chat) return null;

  const isRequest = Boolean(chat.requestContext);
  const options = [
    {
      key: 'this-ad',
      onlyThisAd: true,
      icon: 'tag' as const,
      title: isRequest ? t('chat.archive.forRequest') : t('chat.archive.forAd'),
      detail: t('chat.archive.forThisHint'),
    },
    {
      key: 'whole',
      onlyThisAd: false,
      icon: 'archive' as const,
      title: t('chat.archive.whole'),
      detail: t('chat.archive.wholeHint'),
    },
  ];

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        testID="archive-choice-backdrop"
        className="flex-1 justify-end bg-black/40"
        onPress={onClose}
      >
        <Pressable
          testID="archive-choice-sheet"
          className="rounded-t-3xl bg-white px-5 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
        >
          <View className="mb-3 h-1 w-10 self-center rounded-full bg-[#CBD5E1]" />
          {options.map((o) => (
            <TouchableOpacity
              key={o.key}
              testID={`archive-choice-${o.key}`}
              accessibilityRole="button"
              activeOpacity={0.7}
              onPress={() => onArchive(chat.id, o.onlyThisAd)}
              className="flex-row items-center gap-3 border-b border-gray-100 py-3.5"
            >
              <Feather name={o.icon} size={18} color="#15304D" />
              <View className="flex-1 items-start">
                <Text
                  className="font-cairo-semibold text-[15px] text-[#111111]"
                  style={TEXT_DIR}
                >
                  {o.title}
                </Text>
                <Text
                  className="font-cairo text-[12px] leading-[20px] text-[#6B6A6A]"
                  style={TEXT_DIR}
                >
                  {o.detail}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
