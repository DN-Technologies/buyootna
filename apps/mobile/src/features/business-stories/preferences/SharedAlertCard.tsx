import { Text, View } from 'react-native';

import AlertChips from '@/features/individual/components/activity/alerts/alert-card/AlertChips';
import { getAlertChips, getAlertTitle } from '@/features/individual/utils/alertCard';
import type { AlertItem } from '@/shared/api/alerts.service';
import type { SharedAlert } from '@/shared/api/preferences.service';
import { TEXT_DIR } from '@/shared/utils/rtlText';

/** One of a customer's saved searches, as a business sees it: read only. */
export default function SharedAlertCard({ alert }: { alert: SharedAlert }) {
  const item = alert as AlertItem;
  return (
    <View
      testID={`shared-alert-${alert.id}`}
      className="rounded-md border-[0.5px] border-[#ECECEC] bg-white px-3 py-3"
    >
      <Text
        style={TEXT_DIR}
        className="font-cairo-semibold text-[14px] text-[#15304D]"
      >
        {getAlertTitle(item).title}
      </Text>
      <AlertChips chips={getAlertChips(item)} />
    </View>
  );
}

/** «شاركها العميل»: the client chose to share these. */
export function SharedBadge({ label }: { label: string }) {
  return (
    <View className="rounded-full bg-[#EAF6EE] px-2.5 py-0.5">
      <Text
        style={TEXT_DIR}
        className="font-cairo-semibold text-[12px] text-[#15A72B]"
      >
        {label}
      </Text>
    </View>
  );
}
