import { useQuery } from '@tanstack/react-query';

import { companyRequestsService } from '@/shared/api/companyRequests.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

import type { RequestScope } from '../components/requests/types';

// The same cache entries as the «قيد الانتظار» lists (useCompanyRequests),
// so a reply (which refreshes ['companyRequests']) updates the badge too
const pendingOf = (scope: RequestScope) => ({
  queryKey: ['companyRequests', scope, 'pending', '', {}],
  queryFn: () =>
    companyRequestsService.getMine({ scope, status: 'pending', search: '' }),
});

/**
 * The الطلبات tab's badge (owner): the requests waiting for this company,
 * the private ones it hasn't answered and the public ones it hasn't sent an
 * offer on («قيد الانتظار» in both lists).
 */
export function useWaitingRequestsCount(): number {
  const token = useAuthStore((s) => s.token);
  const own = useQuery({ ...pendingOf('company'), enabled: !!token });
  const open = useQuery({ ...pendingOf('public'), enabled: !!token });
  return (own.data?.length ?? 0) + (open.data?.length ?? 0);
}
