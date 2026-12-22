import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery } from '@tanstack/react-query';
import { forwardRef, useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { Radio } from '@/features/company-clients/components/ClientSortSheet';
import { companyClientsService } from '@/shared/api/companyClients.service';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

export type SendChoice = 'email' | 'sms' | 'both' | 'none';

interface Props {
  open: boolean;
  phone: string | null;
  email: string | null;
  sending: boolean;
  onSend: (send: { email?: boolean; sms?: boolean }) => void;
}

/**
 * How an invoice reaches a client outside the app (owner, Q10): a private
 * link by email, SMS, both, or none («إنشاء فقط»). SMS comes out of the
 * plan's allowance, shown as «متبقي N رسالة».
 */
const SendOptionsSheet = forwardRef<BottomSheetModal, Props>(
  ({ open, phone, email, sending, onSend }, ref) => {
    const allowance = useQuery({
      queryKey: ['company-clients', 'sms-allowance'],
      queryFn: companyClientsService.smsAllowance,
      enabled: open,
    });
    const left = allowance.data?.remaining ?? 0;
    const smsReady = !!phone && !!allowance.data?.available && left > 0;
    const smsWhy = !phone
      ? t('companyApp.invoice.noPhone')
      : allowance.isLoading
        ? '...'
        : !allowance.data?.available
          ? t('companyApp.invoice.smsUnavailable')
          : left > 0
            ? t('companyApp.invoice.smsLeft', { count: left })
            : t('companyApp.invoice.noSmsLeft');

    const options: { key: SendChoice; title: string; sub: string; enabled: boolean }[] = [
      {
        key: 'email',
        title: t('officeApp.profile.email'),
        sub: email ?? t('companyApp.invoice.noEmail'),
        enabled: !!email,
      },
      { key: 'sms', title: t('companyApp.invoice.smsTitle'), sub: smsWhy, enabled: smsReady },
      {
        key: 'both',
        title: t('companyApp.invoice.both'),
        sub: t('companyApp.invoice.bothHint'),
        enabled: !!email && smsReady,
      },
      {
        key: 'none',
        title: t('companyApp.invoice.createOnly'),
        sub: t('companyApp.invoice.createOnlyHint'),
        enabled: true,
      },
    ];

    const [choice, setChoice] = useState<SendChoice>('none');
    // Starts on the best one available
    useEffect(() => {
      if (!open) return;
      setChoice(email ? 'email' : smsReady ? 'sms' : 'none');
    }, [open, email, smsReady]);

    return (
      <ClientSheet ref={ref} title={t('companyApp.invoice.send')} testID="send-options-sheet">
        <View className="gap-3 pt-2">
          <Text
                style={TEXT_DIR} className="font-cairo text-[13px] leading-[20px] text-[#6B6A6A]">
            {t('companyApp.invoice.linkHint')}
          </Text>
          {options.map((o) => {
            const on = choice === o.key;
            return (
              <TouchableOpacity
                key={o.key}
                testID={`send-option-${o.key}`}
                activeOpacity={0.8}
                disabled={!o.enabled}
                accessibilityRole="radio"
                accessibilityState={{ selected: on, disabled: !o.enabled }}
                onPress={() => setChoice(o.key)}
                className={`flex-row items-center justify-between gap-3 rounded-2xl border bg-white px-4 py-3 ${
                  on ? 'border-[#15304D]' : 'border-[#ECECEC]'
                } ${o.enabled ? '' : 'opacity-50'}`}
              >
                <View className="flex-1 gap-0.5">
                  <Text
                style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">{o.title}</Text>
                  <Text
                style={TEXT_DIR} className="font-cairo text-[12px] text-[#6B6A6A]" numberOfLines={1}>
                    {o.sub}
                  </Text>
                </View>
                <Radio on={on} />
              </TouchableOpacity>
            );
          })}
          <View className="flex-row py-3">
            <SheetButton
              testID="send-options-submit"
              label={choice === 'none' ? t('companyApp.invoice.create') : t('companyApp.invoice.send')}
              loading={sending}
              onPress={() =>
                onSend({
                  email: choice === 'email' || choice === 'both' || undefined,
                  sms: choice === 'sms' || choice === 'both' || undefined,
                })
              }
            />
          </View>
        </View>
      </ClientSheet>
    );
  },
);
SendOptionsSheet.displayName = 'SendOptionsSheet';
export default SendOptionsSheet;
