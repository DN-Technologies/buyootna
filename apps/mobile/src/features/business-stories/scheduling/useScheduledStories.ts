import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { storyScheduleService } from '@/shared/api/storySchedule.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

import { SCHEDULE_TEXT } from './strings';

/** Under ['stories']: posting a story refreshes it too. */
export const scheduledKey = (identityId: string | undefined) => [
  'stories',
  identityId,
  'scheduled',
];

/**
 * Business Stories F3 «مجدولة»: the profile's waiting (and today's failed)
 * stories, moving one to another time and cancelling it.
 */
export function useScheduledStories(enabled: boolean) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const queryClient = useQueryClient();
  const key = scheduledKey(identityId);
  const query = useQuery({
    queryKey: key,
    queryFn: () => storyScheduleService.list(),
    enabled: enabled && !!identityId,
    // The countdowns and «تعذر النشر» stay fresh while the studio is open
    refetchInterval: 60_000,
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['stories'] });
  const onError = (error: unknown) =>
    showAlert(t('common.notice'), getApiErrorMessage(error, SCHEDULE_TEXT.failed));
  const reschedule = useMutation({
    mutationFn: ({ id, publishAt }: { id: string; publishAt: string }) =>
      storyScheduleService.reschedule(id, publishAt),
    onSuccess: refresh,
    onError: (error) => {
      onError(error);
      refresh();
    },
  });
  const cancel = useMutation({
    mutationFn: (id: string) => storyScheduleService.cancel(id),
    onSuccess: refresh,
    onError: (error) => {
      onError(error);
      refresh();
    },
  });
  return { query, items: query.data?.items ?? [], reschedule, cancel };
}
