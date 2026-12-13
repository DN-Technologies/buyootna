import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  leadsService,
  type LeadStatus,
  type ManualLeadStatus,
} from '@/shared/api/leads.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

const PAGE = 20;

const leadsKey = (identityId: string | undefined) => ['business-stories', 'leads', identityId];

/** C4: the business's leads, one stage or all, page by page, with the counts. */
export function useLeads(status: LeadStatus | 'ALL') {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const query = useInfiniteQuery({
    queryKey: [...leadsKey(identityId), 'list', status],
    queryFn: ({ pageParam }) =>
      leadsService.list({
        status: status === 'ALL' ? undefined : status,
        cursor: pageParam,
        limit: PAGE,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!identityId,
  });
  const pages = query.data?.pages ?? [];
  return {
    leads: pages.flatMap((p) => p.items),
    counts: pages[0]?.counts ?? {},
    isLoading: query.isLoading,
    isError: query.isError,
    isRefetching: query.isRefetching,
    refetch: () => void query.refetch(),
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
    loadingMore: query.isFetchingNextPage,
  };
}

/** One lead with its history. */
export function useLead(id: string | undefined) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: [...leadsKey(identityId), 'one', id],
    queryFn: () => leadsService.get(id as string),
    enabled: !!identityId && !!id,
  });
}

/** Setting the stage by hand and «إضافة للعملاء»; the lists refresh after. */
export function useLeadMutations(id: string | undefined) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const queryClient = useQueryClient();
  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: leadsKey(identityId) });

  const setStatus = useMutation({
    mutationFn: (body: { status: ManualLeadStatus; note?: string }) =>
      leadsService.setStatus(id as string, body),
    onSuccess: (lead) => {
      queryClient.setQueryData([...leadsKey(identityId), 'one', id], lead);
      refresh();
    },
  });
  const addToClients = useMutation({
    mutationFn: () => leadsService.addToClients(id as string),
    onSuccess: () => {
      refresh();
      void queryClient.invalidateQueries({ queryKey: ['company-clients'] });
    },
  });
  return { setStatus, addToClients };
}
