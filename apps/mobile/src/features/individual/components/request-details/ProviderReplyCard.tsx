import { Text, View } from 'react-native';

import type { RequestReply } from '@/features/company/components/requests/types';
import {
  CardDivider,
  RequestCard,
} from '@/features/individual/components/request-details/RequestCard';
import { t } from '@/shared/i18n';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

function ReplyBlock({ label, text }: { label: string; text: string }) {
  return (
    <View className="gap-3 rounded-[6px] bg-[#F9FAFE] p-[14px]">
      <Text
        className="font-cairo-semibold text-[13px] leading-[20px] text-[#6B6A6A]"
        style={{ ...TEXT_DIR, letterSpacing: 0.26 }}
      >
        {label}
      </Text>
      <Text
        className="font-cairo text-[14px] leading-[21px] text-[#111111]"
        // No negative letterSpacing on wrapping Arabic: iOS stacks the lines
        style={CONTENT_TEXT}
      >
        {text}
      </Text>
    </View>
  );
}

/** The company's answer: الرد, العرض لا يشمل and ملاحظات, on #F9FAFE blocks. */
export function ReplyBlocks({ reply }: { reply: RequestReply }) {
  return (
    <View className="gap-[2px] rounded-[6px] bg-[#F9FAFE]">
      {!!reply.message && <ReplyBlock label={t('activity.requests.reply')} text={reply.message} />}
      {!!reply.excludes && (
        <ReplyBlock label={t('activity.requests.excludes')} text={reply.excludes} />
      )}
      {!!reply.notes && <ReplyBlock label={t('activity.requests.notes')} text={reply.notes} />}
    </View>
  );
}

/** "تفاصيل رد الشركة" card. */
export default function ProviderReplyCard({ reply }: { reply: RequestReply }) {
  if (!reply.message && !reply.excludes && !reply.notes) return null;
  return (
    <RequestCard>
      <Text
        className="font-cairo-bold text-[15px] leading-[20px] text-[#111111]"
        style={TEXT_DIR}
      >
        {t('activity.requests.replyDetails')}
      </Text>
      <CardDivider />
      <ReplyBlocks reply={reply} />
    </RequestCard>
  );
}
