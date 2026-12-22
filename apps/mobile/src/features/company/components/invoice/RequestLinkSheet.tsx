import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { forwardRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { SmallBadge } from '@/features/company-clients/components/ClientCandidatesList';
import ClientSheet from '@/features/company-clients/components/ClientSheet';
import { formatDay } from '@/features/service-invoices/format';
import type { InvoiceableClient } from '@/shared/api/serviceInvoices.service';
import { serviceName } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface Props {
  requests: InvoiceableClient[];
  selectedId: string | null;
  onSelect: (request: InvoiceableClient | null) => void;
}

function Row({
  testID,
  title,
  sub,
  badge,
  on,
  onPress,
  icon = true,
}: {
  testID: string;
  title: string;
  sub: string;
  badge?: { label: string; bg: string; fg: string };
  on: boolean;
  onPress: () => void;
  icon?: boolean;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.8}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      className={`flex-row items-center gap-3 rounded-lg border bg-white p-3 ${
        on ? 'border-[#15304D]' : 'border-[#ECECEC]'
      }`}
    >
      {icon && (
        <View className="h-10 w-10 items-center justify-center rounded-full bg-[#F5F7F9]">
          <Image
            source={require('@/assets/icons/clients/request.svg')}
            style={{ width: 22, height: 22 }}
          />
        </View>
      )}
      <View className="flex-1 gap-1">
        <Text
                style={TEXT_DIR} className="font-cairo-bold text-[14px] text-[#111111]" numberOfLines={1}>
          {title}
        </Text>
        <Text
                style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">{sub}</Text>
      </View>
      {badge && <SmallBadge {...badge} />}
    </TouchableOpacity>
  );
}

// «ربط بطلب خدمة» (frame 11057-13762): the client's accepted or completed
// requests, or «بدون ربط بطلب خدمة»; picking one closes it
const RequestLinkSheet = forwardRef<BottomSheetModal, Props>(
  ({ requests, selectedId, onSelect }, ref) => {
    const pick = (r: InvoiceableClient | null) => {
      onSelect(r);
      if (ref && 'current' in ref) ref.current?.dismiss();
    };
    return (
      <ClientSheet ref={ref} title={t('companyApp.invoice.link')} testID="request-link-sheet">
        <View className="gap-2.5 py-4">
          {requests.map((r) => (
            <Row
              key={r.requestId}
              testID={`request-link-${r.requestId}`}
              title={serviceName(r.title)}
              sub={formatDay(r.completedAt ?? r.acceptedAt)}
              badge={
                r.completedAt
                  ? { label: t('companyApp.invoice.completed'), bg: '#E1EFEC', fg: '#15A72B' }
                  : { label: t('companyApp.invoice.accepted'), bg: '#E8EDFF', fg: '#0027C3' }
              }
              on={r.requestId === selectedId}
              onPress={() => pick(r)}
            />
          ))}
          <Row
            testID="request-link-none"
            title={t('companyApp.invoice.noLink')}
            sub={t('companyApp.invoice.noLinkHint')}
            on={!selectedId}
            icon={false}
            onPress={() => pick(null)}
          />
        </View>
      </ClientSheet>
    );
  },
);
RequestLinkSheet.displayName = 'RequestLinkSheet';
export default RequestLinkSheet;
