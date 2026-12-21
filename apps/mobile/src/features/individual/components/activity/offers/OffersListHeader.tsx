import { Text, View } from 'react-native';

import ActivityFilterPills, {
  FilterPill,
} from '@/features/individual/components/activity/ActivityFilterPills';
import type { MyRequestStatus } from '@/features/individual/components/activity/offers/requestStatus';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface OffersListHeaderProps {
  pills: FilterPill<MyRequestStatus>[];
  activeStatus: MyRequestStatus;
  onStatusChange: (status: MyRequestStatus) => void;
}

/** Status pills of عروضي (with counts), and the rejected-requests note. */
export default function OffersListHeader({
  pills,
  activeStatus,
  onStatusChange,
}: OffersListHeaderProps) {
  return (
    <View style={{ width: '100%' }}>
      <ActivityFilterPills
        filterPills={pills}
        activeFilterId={activeStatus}
        onFilterChange={onStatusChange}
        variant="tag"
      />

      {activeStatus === 'rejected' && (
        <Text
          className="mb-[15px] font-cairo text-[14px] text-[#111111]"
          style={{ ...TEXT_DIR, letterSpacing: -0.408 }}
        >
          {t('activity.requests.rejectedHint')}
        </Text>
      )}
    </View>
  );
}
