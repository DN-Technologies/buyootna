import { Image } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

import { formatDay, formatMoney } from '@/features/service-invoices/format';
import type {
  ClientNote,
  ClientRequest,
} from '@/shared/api/companyClients.service';
import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import { serviceName } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { CONTENT_TEXT, MIRROR_IN_LTR, TEXT_DIR } from '@/shared/utils/rtlText';

import { timeAgo } from '../constants';

const MONTHS = [
  t('time.month.january'),
  t('time.month.february'),
  t('time.month.march'),
  t('time.month.april'),
  t('time.month.may'),
  t('time.month.june'),
  t('time.month.july'),
  t('time.month.august'),
  t('time.month.september'),
  t('time.month.october'),
  t('time.month.november'),
  t('time.month.december'),
];
// «12 نوفمبر»
const dayMonth = (v: string) => {
  const d = new Date(v);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

/** The navy 28x20 pill with the arrow that opens a card. */
function OpenPill() {
  return (
    <View className="h-5 w-7 items-center justify-center rounded-full bg-[#15304D]">
      <Image
        source={require('@/assets/icons/clients/arrow-open.svg')}
        style={{ width: 17, height: 17, ...MIRROR_IN_LTR }}
      />
    </View>
  );
}

function IconLine({ icon, text, color = '#4C4C4C', bold = false }: {
  icon: number;
  text: string;
  color?: string;
  bold?: boolean;
}) {
  return (
    <View className="flex-row items-center gap-[5px] py-0.5">
      <Image source={icon} style={{ width: 14, height: 14 }} />
      <Text
        className={`${bold ? 'font-cairo-semibold' : 'font-cairo-medium'} text-[14px]`}
        style={{ ...TEXT_DIR, color }}
        numberOfLines={1}
      >
        {text}
      </Text>
    </View>
  );
}

/** A request of the client (frame 11071-151310 «الطلبات»). */
export function RequestCard({
  request,
  onPress,
  width,
}: {
  request: ClientRequest;
  onPress: () => void;
  width?: number;
}) {
  return (
    <TouchableOpacity
      testID={`client-request-${request.id}`}
      activeOpacity={0.8}
      onPress={onPress}
      style={width ? { width } : undefined}
      className="gap-2 rounded-md border-[0.5px] border-[#ECECEC] bg-[#FEFEFE] px-[14px] pb-[14px] pt-4"
    >
      <View className="flex-row items-start justify-between gap-2">
        <Text
                style={TEXT_DIR}
          className="flex-1 font-cairo-bold text-[14px] text-[#111111]"
          numberOfLines={1}
        >
          {serviceName(request.title)}
        </Text>
        <Text
                style={TEXT_DIR} className="font-cairo-medium text-[12px] text-[#6B6A6A]">
          {dayMonth(request.createdAt)}
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-4">
        {request.location ? (
          <IconLine
            icon={require('@/assets/icons/clients/location.svg')}
            text={request.location}
          />
        ) : null}
        {request.attachmentsCount > 0 ? (
          <IconLine
            icon={require('@/assets/icons/clients/attach.svg')}
            text={t('clients.count.attachments', { count: request.attachmentsCount })}
          />
        ) : null}
      </View>
      <View className="flex-row items-center justify-between">
        {request.priceRange ? (
          <IconLine
            icon={require('@/assets/icons/clients/wallet.svg')}
            text={t('common.amountKwd', { amount: request.priceRange })}
            color="#15A72B"
            bold
          />
        ) : (
          <View />
        )}
        <OpenPill />
      </View>
    </TouchableOpacity>
  );
}

/** An invoice of the client («فواتير الخدمات»). */
export function ClientInvoiceCard({
  invoice,
  onPress,
  width,
}: {
  invoice: ServiceInvoice;
  onPress: () => void;
  width?: number;
}) {
  const cancelled = !!invoice.cancelledAt;
  const line = cancelled
    ? t('serviceInvoices.cancelled')
    : invoice.paidAt
      ? t('serviceInvoices.paidOn', { date: formatDay(invoice.paidAt) })
      : t('serviceInvoices.awaitingPayment');
  return (
    <TouchableOpacity
      testID={`client-invoice-${invoice.id}`}
      activeOpacity={0.8}
      onPress={onPress}
      style={width ? { width } : undefined}
      className="rounded-md border-[0.5px] border-[#ECECEC] bg-white px-[14px] pt-[14px]"
    >
      <View className="flex-row items-start gap-3">
        <View className="flex-1 gap-2.5">
          <Text
                style={TEXT_DIR} className="font-cairo-bold text-[14px] text-[#111111]">
            {invoice.invoiceNo}
          </Text>
          <Text
                style={TEXT_DIR}
            className="font-cairo-medium text-[13px] text-[#6B6A6A]"
            numberOfLines={1}
          >
            {invoice.project ? `${invoice.title} • ${invoice.project}` : invoice.title}
          </Text>
        </View>
        <Text
          className="font-cairo-semibold text-[16px]"
          style={{ ...TEXT_DIR, color: cancelled ? '#A6A6A6' : '#15A72B' }}
        >
          {formatMoney(invoice.total)}
        </Text>
      </View>
      <View className="mt-3 h-px bg-[#ECECEC]" />
      <View className="h-10 flex-row items-center justify-between">
        <Text
          className="font-cairo-medium text-[13px]"
          style={{ ...TEXT_DIR,
            color: cancelled ? '#9C1E28' : invoice.paidAt ? '#111111' : '#B97500',
          }}
        >
          {line}
        </Text>
        <OpenPill />
      </View>
    </TouchableOpacity>
  );
}

/** A note on the client (frame 11071-151310 «ملاحظات»). */
export function NoteCard({
  note,
  onPress,
  width,
}: {
  note: ClientNote;
  onPress: () => void;
  width?: number;
}) {
  return (
    <TouchableOpacity
      testID={`client-note-${note.id}`}
      activeOpacity={0.8}
      onPress={onPress}
      style={width ? { width } : undefined}
      className="gap-2 rounded-md border-[0.5px] border-[#ECECEC] bg-[#FEFEFE] px-[14px] pb-[14px] pt-2"
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-1 flex-row items-center gap-1.5">
          <Image
            source={require('@/assets/icons/clients/note-bubble.svg')}
            style={{ width: 18, height: 18 }}
          />
          <Text
                style={TEXT_DIR}
            className="shrink font-cairo-bold text-[14px] text-[#111111]"
            numberOfLines={1}
          >
            {note.title}
          </Text>
        </View>
        <View className="h-6 w-8 items-center justify-center">
          <Image
            source={require('@/assets/icons/clients/note-menu.svg')}
            style={{ width: 22, height: 22 }}
          />
        </View>
      </View>
      <Text
                style={CONTENT_TEXT}
        className="font-cairo-medium text-[13px] leading-[19.5px] text-[#313131]"
        numberOfLines={3}
      >
        {note.body}
      </Text>
      <Text
                style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
        {timeAgo(note.createdAt)}
      </Text>
    </TouchableOpacity>
  );
}

/** «الطلبات» + «عرض الكل» */
export function SectionHeader({
  title,
  onSeeAll,
  testID,
}: {
  title: string;
  onSeeAll?: () => void;
  testID: string;
}) {
  return (
    <View className="flex-row items-center justify-between px-4">
      <Text
                style={TEXT_DIR} className="font-almarai-bold text-[17px] text-[#111111]">{title}</Text>
      {onSeeAll && (
        <TouchableOpacity
          testID={`${testID}-all`}
          activeOpacity={0.7}
          onPress={onSeeAll}
          className="h-7 justify-center pr-2"
        >
          <Text
                style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#15304D]">
            {t('more.balance.viewAll')}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
