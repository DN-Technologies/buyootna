import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type CampaignAction,
  type CampaignInput,
  campaignsService,
} from '@/shared/api/campaigns.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

export const CAMPAIGNS_KEY = 'campaigns';

/** The business's «الحملات», newest first (flag on only). */
export function useCampaigns(enabled = true) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: [CAMPAIGNS_KEY, identityId, 'all'],
    queryFn: campaignsService.list,
    enabled: enabled && !!identityId,
  });
}

export function useCampaign(id: string | undefined) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: [CAMPAIGNS_KEY, identityId, id],
    queryFn: () => campaignsService.get(id!),
    enabled: !!id && !!identityId,
  });
}

/** E2: the «الأداء» tab's numbers, fetched when the tab opens. */
export function useCampaignStats(id: string | undefined, enabled: boolean) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: [CAMPAIGNS_KEY, identityId, id, 'stats'],
    queryFn: () => campaignsService.stats(id!),
    enabled: enabled && !!id && !!identityId,
  });
}

export function useCampaignMutations() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: [CAMPAIGNS_KEY] });
  const fail = (e: unknown) =>
    showAlert(t('common.notice'), getApiErrorMessage(e, t('storyCampaigns.saveFailed')));
  const save = useMutation({
    mutationFn: (v: { id?: string; input: CampaignInput }) =>
      v.id ? campaignsService.update(v.id, v.input) : campaignsService.create(v.input),
    onSuccess: done,
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: (id: string) => campaignsService.remove(id),
    onSuccess: done,
    onError: fail,
  });
  // E3: «تشغيل»، «إيقاف مؤقت»…
  const act = useMutation({
    mutationFn: (v: { id: string; action: CampaignAction }) => campaignsService.act(v.id, v.action),
    onSuccess: done,
    onError: fail,
  });
  return { save, remove, act };
}
