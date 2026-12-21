import type { BusinessHubProps } from '@/shared/components/business-hub/BusinessHub';
import type { AdBalance } from '@/shared/components/business-hub/hubItems';
import { HUB_TEXT } from '@/shared/components/business-hub/strings';

import type { OfficeDashboard } from '../types';

interface OfficeHomeQuery {
  dashboard?: OfficeDashboard;
  isDashboardLoading: boolean;
  dashboardError: string | null;
  refetch: () => unknown;
}

/**
 * «مركز العمل» for the office home, from its dashboard. «اليوم» has the ads
 * it can still publish (packages and free ads, as «عقارات المكتب» counts
 * them): the four figures below already show today's messages and the
 * views, and the messages count archived chats too.
 */
export function officeHub(home: OfficeHomeQuery): BusinessHubProps {
  const billing = home.dashboard?.billing;
  const retry = () => void home.refetch();
  const adBalance: AdBalance = billing
    ? { status: 'ready', value: billing.adsRemaining + billing.freeAdsRemaining }
    : { status: home.isDashboardLoading ? 'loading' : 'error', retry };
  return {
    type: 'OFFICE',
    adBalance,
    numbers: [
      {
        key: 'adBalance',
        label: HUB_TEXT.adBalance,
        status: adBalance.status,
        value: adBalance.value,
        retry,
      },
    ],
  };
}
