import { useQuery, useQueryClient } from '@tanstack/react-query';

import { type OfficeAdSettings, officeService } from '@/shared/api/office.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

/**
 * «ادارة الاعلانات»'s switches. A change shows at once; if saving fails, that
 * switch goes back and the office is told.
 */
export function useOfficeAdSettings() {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const queryClient = useQueryClient();
  const queryKey = ['officeAdSettings', identityId];
  const { data, isLoading, error, refetch } = useQuery({
    queryKey,
    queryFn: officeService.getAdSettings,
    enabled: !!identityId,
  });

  const change = async (name: keyof OfficeAdSettings, value: boolean) => {
    const put = (next: boolean) =>
      queryClient.setQueryData<OfficeAdSettings>(
        queryKey,
        (prev) => prev && { ...prev, [name]: next },
      );
    put(value);
    try {
      await officeService.updateAdSettings({ [name]: value });
    } catch (e) {
      put(!value);
      showAlert(t('common.error'), getApiErrorMessage(e, t('officeApp.manage.saveFailed')));
    }
  };

  return { settings: data, isLoading, error, refetch, change };
}
