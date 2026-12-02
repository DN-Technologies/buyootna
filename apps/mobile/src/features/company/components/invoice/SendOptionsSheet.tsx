import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery } from '@tanstack/react-query';
import { forwardRef, useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { Radio } from '@/features/company-clients/components/ClientSortSheet';
import { companyClientsService } from '@/shared/api/companyClients.service';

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
      ? 'لا يوجد رقم هاتف للعميل'
      : allowance.isLoading
        ? '...'
        : !allowance.data?.available
          ? 'الرسائل النصية غير متاحة حالياً'
          : left > 0
            ? `متبقي ${left} رسالة`
            : 'لا يوجد رصيد رسائل في باقتك الحالية';

    const options: { key: SendChoice; title: string; sub: string; enabled: boolean }[] = [
      {
        key: 'email',
        title: 'البريد الالكتروني',
        sub: email ?? 'لا يوجد بريد الكتروني للعميل',
        enabled: !!email,
      },
      { key: 'sms', title: 'رسالة نصية SMS', sub: smsWhy, enabled: smsReady },
      {
        key: 'both',
        title: 'البريد والرسالة النصية',
        sub: 'يصل الرابط بالطريقتين',
        enabled: !!email && smsReady,
      },
      {
        key: 'none',
        title: 'إنشاء فقط',
        sub: 'بدون ارسال، يمكنك مشاركتها لاحقاً',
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
      <ClientSheet ref={ref} title="ارسال الفاتورة" testID="send-options-sheet">
        <View className="gap-3 pt-2">
          <Text
                style={{ writingDirection: 'rtl' }} className="font-cairo text-[13px] leading-[20px] text-[#6B6A6A]">
            يصل للعميل رابط خاص لعرض الفاتورة وتحميلها.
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
                style={{ writingDirection: 'rtl' }} className="font-cairo-semibold text-[14px] text-[#111111]">{o.title}</Text>
                  <Text
                style={{ writingDirection: 'rtl' }} className="font-cairo text-[12px] text-[#6B6A6A]" numberOfLines={1}>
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
              label={choice === 'none' ? 'إنشاء الفاتورة' : 'ارسال الفاتورة'}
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
