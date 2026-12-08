import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import {
  type ClientFilter,
  type ClientSort,
  companyClientsService,
} from '@/shared/api/companyClients.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

const SEARCH_DEBOUNCE_MS = 350;

/**
 * «قائمة العملاء»: search (debounced), the pills and the sort go to the API.
 * With a listId (Business Stories A3), only that list's members.
 */
export function useCompanyClients(listId?: string) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [filter, setFilter] = useState<ClientFilter>('all');
  const [sort, setSort] = useState<ClientSort>('default');

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const query = useQuery({
    queryKey: ['company-clients', 'list', identityId, debounced.trim(), filter, sort, listId ?? null],
    queryFn: () =>
      companyClientsService.list({ search: debounced, filter, sort, listId }),
    enabled: !!identityId,
    placeholderData: (previous) => previous,
  });

  return {
    stats: query.data?.stats,
    clients: query.data?.items ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    isRefetching: query.isRefetching,
    refetch: query.refetch,
    search,
    setSearch,
    isSearching: debounced.trim().length > 0 || filter !== 'all',
    filter,
    setFilter,
    sort,
    setSort,
  };
}

/** One client's page. */
export function useCompanyClient(id: string | undefined) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const query = useQuery({
    queryKey: ['company-clients', 'one', identityId, id],
    queryFn: () => companyClientsService.get(id as string),
    enabled: !!identityId && !!id,
  });
  return {
    client: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    isRefetching: query.isRefetching,
    refetch: query.refetch,
  };
}

/** The invoice picker / «اضافة عميل»: the list plus people it dealt with. */
export function useClientCandidates(search: string, enabled = true) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const [debounced, setDebounced] = useState(search);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);
  const query = useQuery({
    queryKey: ['company-clients', 'candidates', identityId, debounced.trim()],
    queryFn: () => companyClientsService.candidates(debounced),
    enabled: enabled && !!identityId,
    placeholderData: (previous) => previous,
  });
  return {
    candidates: query.data ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
