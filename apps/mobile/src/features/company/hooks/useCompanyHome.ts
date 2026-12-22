import { useQuery } from '@tanstack/react-query';

import apiClient from '@/shared/api/api';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';

export interface CompanyDashboardData {
  listings: {
    activeCount: number;
    totalViews: number;
  };
  billing: {
    hasActivePlan: boolean;
    activePlanName: string | null;
    adsRemaining: number;
    hasOverdueInvoice: boolean;
    // Where the company's subscription stands; older APIs omit both
    subscriptionStatus?: 'TRIAL' | 'ACTIVE' | 'EXPIRED' | 'NONE';
    // Days left of the free trial, null outside one
    trialDaysLeft?: number | null;
  };
}

async function fetchCompanyDashboard(): Promise<CompanyDashboardData> {
  const response = await apiClient.get<CompanyDashboardData>(
    '/companies/me/dashboard',
  );
  return response.data;
}

export function useCompanyHome() {
  const { token } = useAuthStore();

  const query = useQuery({
    queryKey: ['companyDashboard'],
    queryFn: fetchCompanyDashboard,
    enabled: !!token,
  });

  const error = query.error
    ? (query.error as any)?.response?.data?.message || t('officeApp.loadFailed')
    : null;

  return {
    data: query.data,
    isLoading: query.isLoading,
    error,
    refetch: query.refetch,
  };
}
