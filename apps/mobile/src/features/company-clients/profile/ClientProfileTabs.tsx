import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

export type ClientTab = 'overview' | 'requests' | 'invoices' | 'notes';

const TABS: { key: ClientTab; label: string }[] = [
  { key: 'overview', label: t('clients.tabs.overview') },
  { key: 'requests', label: t('companyApp.requests.title') },
  { key: 'invoices', label: t('officeApp.more.invoices') },
  { key: 'notes', label: t('clients.notes') },
];

/** نظرة عامة / الطلبات / الفواتير / الملاحظات; an office has no invoices. */
export default function ClientProfileTabs({
  tab,
  onChange,
  isOffice,
}: {
  tab: ClientTab;
  onChange: (tab: ClientTab) => void;
  isOffice: boolean;
}) {
  return (
    <View className="flex-row border-b border-[#EBECEE] px-4">
      {TABS.filter((t) => !isOffice || t.key !== 'invoices').map((t) => {
        const on = t.key === tab;
        return (
          <TouchableOpacity
            key={t.key}
            testID={`client-tab-${t.key}`}
            activeOpacity={0.8}
            onPress={() => onChange(t.key)}
            className="h-11 flex-1 items-center justify-end"
          >
            <Text
              style={TEXT_DIR}
              className={`pb-2 text-[15px] ${on ? 'font-almarai-bold text-[#C5A36D]' : 'font-almarai text-[#6B6A6A]'}`}
            >
              {t.label}
            </Text>
            <View
              className="h-0.5 w-full rounded-t-md"
              style={{ backgroundColor: on ? '#C5A36D' : 'transparent' }}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
