import { Feather } from '@expo/vector-icons';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import Avatar from '@/shared/components/ui/Avatar';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface NewChatIntroProps {
  name: string;
  avatarUrl: string | null;
  // Opens their profile; absent when there's none to open
  onOpenProfile?: () => void;
  // First messages to suggest; none when they can't be written to
  starters: string[];
  // Puts the starter in the message box (to edit, not sent)
  onPickStarter: (text: string) => void;
}

/**
 * A chat with no messages yet: who it's with, a line on where to start,
 * first messages to pick, and a safety note, instead of a blank screen.
 * The chat's ad or request stays in the pinned bar above.
 */
export default function NewChatIntro({
  name,
  avatarUrl,
  onOpenProfile,
  starters,
  onPickStarter,
}: NewChatIntroProps) {
  return (
    <ScrollView
      testID="new-chat-intro"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 24,
      }}
    >
      <TouchableOpacity
        testID="new-chat-intro-profile"
        disabled={!onOpenProfile}
        onPress={onOpenProfile}
        accessibilityRole={onOpenProfile ? 'button' : undefined}
        accessibilityLabel={onOpenProfile ? `عرض ملف ${name}` : name}
        activeOpacity={0.8}
        className="items-center"
      >
        <View className="h-[72px] w-[72px] overflow-hidden rounded-full border-[0.5px] border-[#C5A36D]">
          <Avatar uri={avatarUrl} name={name} />
        </View>
        <Text
          className="mt-3 text-center font-cairo-bold text-[16px] leading-[24px] text-[#111111]"
          numberOfLines={2}
        >
          {name}
        </Text>
        {onOpenProfile && (
          <Text className="mt-1 text-center font-cairo-medium text-[13px] leading-[20px] text-[#C5A36D] underline">
            عرض الملف
          </Text>
        )}
      </TouchableOpacity>

      <Text className="mt-5 text-center font-cairo-medium text-[14px] leading-[22px] text-[#64748B]">
        لا توجد رسائل بعد. ابدأ المحادثة برسالة من عندك أو اختر واحدة:
      </Text>

      {starters.length > 0 && (
        <View
          testID="new-chat-starters"
          className="mt-4 w-full flex-row flex-wrap justify-center"
          style={{ gap: 8 }}
        >
          {starters.map((text) => (
            <TouchableOpacity
              key={text}
              testID="new-chat-starter"
              accessibilityRole="button"
              accessibilityHint="يضعها في خانة الرسالة لتعدّلها قبل الإرسال"
              activeOpacity={0.7}
              onPress={() => onPickStarter(text)}
              className="min-h-[40px] justify-center rounded-full border-[0.5px] border-[#C5A36D] bg-[#FBEFCD]/40 px-4 py-2"
            >
              <Text className="text-center font-cairo-medium text-[13px] leading-[20px] text-[#111111]">
                {text}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View
        className="mt-6 flex-row items-start rounded-xl bg-[#F8FAFC] px-3 py-2"
        style={{ gap: 6 }}
      >
        <Feather name="shield" size={14} color="#64748B" style={{ marginTop: 3 }} />
        <Text
          className="shrink font-cairo text-[12px] leading-[19px] text-[#64748B]"
          style={TEXT_DIR}
        >
          لا تحوّل أي مبلغ قبل معاينة العقار والتأكد من المعلن.
        </Text>
      </View>
    </ScrollView>
  );
}
