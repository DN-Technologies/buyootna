import { Image } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

import { SmallBadge } from '@/features/company-clients/components/ClientCandidatesList';
import { formatDay } from '@/features/service-invoices/format';
import type { InvoiceableClient } from '@/shared/api/serviceInvoices.service';
import Avatar from '@/shared/components/ui/Avatar';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { type InvoiceClient, isOutsideClient } from './invoiceClient';

const BADGE = {
  list: { label: t('officeApp.more.clients'), bg: '#E1EFEC', fg: '#15A72B' },
  outside: { label: t('companyApp.invoice.external'), bg: '#FDEEE3', fg: '#C25B1A' },
  user: { label: t('companyApp.invoice.serviceRequest'), bg: '#F9F8F5', fg: '#4D2C15' },
};

interface Props {
  client: InvoiceClient;
  // App users only: the request it's for, and «تغيير»
  linkable: boolean;
  request: InvoiceableClient | null;
  onChangeRequest: () => void;
}

/**
 * «الفاتورة إلى» (frames 11057-13559 / 11059-13930 / 11064-14357): who
 * it's for, then «طلب الخدمة المرتبط» for app users.
 */
export default function InvoiceToCard({ client, linkable, request, onChangeRequest }: Props) {
  const outside = isOutsideClient(client);
  const badge = outside ? BADGE.outside : client.kind === 'list' ? BADGE.list : BADGE.user;
  const subtitle = outside
    ? (client.kind !== 'user' && (client.email || client.phone)) || ''
    : client.kind !== 'external' && client.lastInvoiceAt
      ? t('companyApp.invoice.lastInvoice', { date: formatDay(client.lastInvoiceAt) })
      : t('companyApp.invoice.noneYet');
  const avatar = client.kind === 'external' ? null : client.avatarUrl;

  return (
    <View testID="invoice-to-card" className="gap-5 rounded-lg bg-[#E0E7EF] p-3">
      <View className="gap-3.5">
        <Text
                style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#6B6A6A]">{t('companyApp.invoice.to')}</Text>
        <View className="flex-row items-center gap-3">
          <View className="h-[42px] w-[42px] overflow-hidden rounded-full">
            <Avatar uri={avatar} name={client.name} />
          </View>
          <View className="flex-1 gap-1.5">
            <Text
                style={TEXT_DIR} className="font-cairo-bold text-[15px] text-[#111111]" numberOfLines={1}>
              {client.name}
            </Text>
            {subtitle ? (
              <Text
                style={TEXT_DIR} className="font-cairo-medium text-[14px] text-[#313131]" numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          <SmallBadge {...badge} />
        </View>
      </View>

      {linkable && (
        <View className="gap-3.5">
          <Text
                style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#6B6A6A]">
            {t('companyApp.invoice.linkedRequest')}
          </Text>
          <View className="flex-row items-center gap-2">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-[#F5F7F9]">
              <Image
                source={require('@/assets/icons/clients/request.svg')}
                style={{ width: 22, height: 22 }}
              />
            </View>
            <View className="flex-1 gap-1.5">
              <Text
                style={TEXT_DIR} className="font-cairo-bold text-[14px] text-[#111111]" numberOfLines={1}>
                {request ? request.title : t('companyApp.invoice.noLink')}
              </Text>
              {request ? (
                <View className="flex-row items-center gap-2">
                  <Text
                style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
                    {formatDay(request.completedAt ?? request.acceptedAt)}
                  </Text>
                  <SmallBadge
                    {...(request.completedAt
                      ? { label: t('companyApp.invoice.completed'), bg: '#E1EFEC', fg: '#15A72B' }
                      : { label: t('companyApp.invoice.accepted'), bg: '#E8EDFF', fg: '#0027C3' })}
                  />
                </View>
              ) : (
                <Text
                style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
                  {t('companyApp.invoice.noLinkHint')}
                </Text>
              )}
            </View>
            <TouchableOpacity
              testID="invoice-request-change"
              activeOpacity={0.7}
              onPress={onChangeRequest}
              className="justify-center px-2"
              hitSlop={8}
            >
              <Text
                style={TEXT_DIR} className="font-cairo-bold text-[13px] text-[#15304D]">{t('companyApp.change')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}
