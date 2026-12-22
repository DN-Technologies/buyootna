import { useQuery } from '@tanstack/react-query';

import { companyRequestsService } from '@/shared/api/companyRequests.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';

export function useCompanyRequestDetails(id: string | undefined) {
  const { token } = useAuthStore();
  // The profile it's read as: a notification switches to the company first,
  // and a read made as the other profile must not stand in for it (QA)
  const identityId = useAuthStore((s) => s.activeIdentity?.id);

  const query = useQuery({
    queryKey: ['companyRequest', id, identityId],
    queryFn: () => companyRequestsService.getById(id as string),
    enabled: !!token && !!id,
  });

  const error = query.error
    ? (query.error as any)?.response?.data?.message || t('companyApp.requests.loadOneFailed')
    : null;

  return {
    data: query.data,
    isLoading: query.isLoading,
    error,
    refetch: query.refetch,
  };
}
