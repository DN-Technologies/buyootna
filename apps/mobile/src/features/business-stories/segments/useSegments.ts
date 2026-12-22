import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { type SegmentRules, segmentsService } from '@/shared/api/segments.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

export const SEGMENTS_KEY = 'segments';
const COUNT_DEBOUNCE_MS = 400;

/** The business's «شرائح ذكية» with who each reaches now. */
export function useSegments(enabled = true) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: [SEGMENTS_KEY, identityId, 'all'],
    queryFn: segmentsService.list,
    enabled: enabled && !!identityId,
  });
}

export function useSegment(id: string | undefined) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: [SEGMENTS_KEY, identityId, id],
    queryFn: () => segmentsService.get(id!),
    enabled: !!id && !!identityId,
  });
}

/** The editor's live «عدد العملاء», once the rules stop changing. */
export function useSegmentCount(rules: SegmentRules) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const key = JSON.stringify(rules);
  const [settled, setSettled] = useState(key);
  useEffect(() => {
    const t = setTimeout(() => setSettled(key), COUNT_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [key]);
  const settledRules = JSON.parse(settled) as SegmentRules;
  return useQuery({
    queryKey: [SEGMENTS_KEY, identityId, 'count', settled],
    queryFn: () => segmentsService.count(settledRules),
    // The rules that settled, not the ones being typed: right after the
    // first condition they were still empty (the server refuses those)
    enabled: !!identityId && settledRules.conditions.length > 0,
    placeholderData: (previous) => previous,
  });
}

export function useSegmentMutations() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: [SEGMENTS_KEY] });
  const fail = (e: unknown) => showAlert(t('common.notice'), getApiErrorMessage(e, t('bstories.segments.saveFailed')));
  const save = useMutation({
    mutationFn: (v: { id?: string; name: string; rules: SegmentRules }) =>
      v.id
        ? segmentsService.update(v.id, { name: v.name, rules: v.rules })
        : segmentsService.create(v.name, v.rules),
    onSuccess: done,
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: (id: string) => segmentsService.remove(id),
    onSuccess: done,
    onError: fail,
  });
  return { save, remove };
}
