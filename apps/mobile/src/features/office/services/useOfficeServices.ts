import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  type OfficeService,
  officeService,
  type OfficeServicePatch,
} from '@/shared/api/office.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

/** The office's services, and every change «ادارة الخدمات» makes to them. */
export function useOfficeServices() {
  const queryClient = useQueryClient();
  const officeId = useAuthStore((s) => s.activeIdentity?.id);
  const queryKey = ['officeServices', officeId];
  const [busy, setBusy] = useState(false);
  const { data, error, refetch } = useQuery({
    queryKey,
    queryFn: officeService.listServices,
    enabled: !!officeId,
  });

  // The API answers with the list as it now is. True when it went through
  const run = async (change: () => Promise<OfficeService[]>) => {
    if (busy) return false;
    setBusy(true);
    try {
      queryClient.setQueryData(queryKey, await change());
      // The home's «خدمات نشطة» and the profile's «الخدمات» show them
      void queryClient.invalidateQueries({ queryKey: ['officeHome'] });
      void queryClient.invalidateQueries({ queryKey: ['office', officeId] });
      return true;
    } catch (e) {
      showAlert(t('common.error'), getApiErrorMessage(e, t('officeApp.saveFailed')));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    services: data,
    error,
    refetch,
    busy,
    update: (id: string, patch: OfficeServicePatch) =>
      run(() => officeService.updateService(id, patch)),
    setAllHidden: (isHidden: boolean) =>
      run(() => officeService.setAllServicesHidden(isHidden)),
    remove: (id: string) => run(() => officeService.deleteService(id)),
    removeAll: () => run(() => officeService.deleteAllServices()),
  };
}
