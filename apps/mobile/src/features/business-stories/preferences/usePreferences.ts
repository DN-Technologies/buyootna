import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type ClientPreferencePayload,
  preferencesService,
} from '@/shared/api/preferences.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

const KEY = 'client-preferences';
export const RECEIVED_KEY = 'shared-preferences';

/** A client's «التفضيلات»: what the business noted and what they shared. */
export function useClientPreferences(clientId: string | undefined, enabled = true) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: [KEY, identityId, clientId],
    queryFn: () => preferencesService.forClient(clientId!),
    enabled: enabled && !!clientId && !!identityId,
  });
}

export function useSavePreferences(clientId: string) {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: [KEY] });
  const fail = (e: unknown) => showAlert(t('common.notice'), getApiErrorMessage(e, t('bstories.preferences.saveFailed')));
  const save = useMutation({
    mutationFn: (data: ClientPreferencePayload) => preferencesService.record(clientId, data),
    onSuccess: done,
    onError: fail,
  });
  const clear = useMutation({
    mutationFn: () => preferencesService.clear(clientId),
    onSuccess: done,
    onError: fail,
  });
  return { save, clear };
}

/** «شاركوا تفضيلاتهم»: customers sharing with the business now. */
export function useReceivedShares(enabled = true) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: [RECEIVED_KEY, identityId, 'all'],
    queryFn: preferencesService.received,
    enabled: enabled && !!identityId,
  });
}
