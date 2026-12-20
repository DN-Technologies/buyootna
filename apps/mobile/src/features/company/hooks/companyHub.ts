import type { BusinessHubProps } from '@/shared/components/business-hub/BusinessHub';
import { startOfKuwaitDay } from '@/shared/components/business-hub/kuwaitDay';
import { HUB_TEXT } from '@/shared/components/business-hub/strings';

interface RequestsQuery {
  data: { createdAt: string }[];
  isLoading: boolean;
  error: string | null;
  refetch: () => unknown;
}

/**
 * «مركز العمل» for the company home, from the two request lists it already
 * loads. «اليوم» has the requests that arrived today, private and public:
 * the unread messages are right below in the four figures.
 */
export function companyHub(
  privateRequests: RequestsQuery,
  publicRequests: RequestsQuery,
  now = new Date(),
): BusinessHubProps {
  const lists = [privateRequests, publicRequests];
  const since = startOfKuwaitDay(now).getTime();
  const status = lists.some((l) => l.isLoading)
    ? 'loading'
    : lists.some((l) => l.error)
      ? 'error'
      : 'ready';
  return {
    type: 'COMPANY',
    numbers: [
      {
        key: 'requestsToday',
        label: HUB_TEXT.requestsToday,
        status,
        value:
          status === 'ready'
            ? lists
                .flatMap((l) => l.data)
                .filter((r) => new Date(r.createdAt).getTime() >= since).length
            : undefined,
        retry: () => lists.forEach((l) => l.error && l.refetch()),
      },
    ],
  };
}
