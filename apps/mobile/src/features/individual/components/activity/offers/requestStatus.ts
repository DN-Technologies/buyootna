import type { CompanyRequestItem } from '@/features/company/components/requests/types';
import { t } from '@/shared/i18n';

export type MyRequestStatus = CompanyRequestItem['status'];

// Order of the عروضي status pills
export const MY_REQUEST_STATUSES: { id: MyRequestStatus; label: string }[] = [
  { id: 'pending', label: t('activity.requests.status.pending') },
  { id: 'responded', label: t('activity.requests.status.replied') },
  { id: 'accepted', label: t('activity.requests.status.accepted') },
  { id: 'rejected', label: t('activity.requests.status.rejected') },
];

export function countByStatus(
  requests: CompanyRequestItem[],
): Record<MyRequestStatus, number> {
  const counts: Record<MyRequestStatus, number> = {
    pending: 0,
    responded: 0,
    accepted: 0,
    rejected: 0,
  };
  for (const r of requests) if (r.status in counts) counts[r.status] += 1;
  return counts;
}

export function myRequestPills(requests: CompanyRequestItem[]) {
  const counts = countByStatus(requests);
  return MY_REQUEST_STATUSES.map(({ id, label }) => ({
    id,
    label: `${label} (${counts[id]})`,
  }));
}
