import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { type ReviewState, type ReviewStep, teamService,type TeamStory } from '@/shared/api/team.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { INPUT_ALIGN, TEXT_DIR } from '@/shared/utils/rtlText';

export const TEAM_DRAFTS_KEY = 'story-team-drafts';

export function reviewStateLabel(state: ReviewState | null, status: TeamStory['status']): string {
  if (state === 'IN_REVIEW') return t('storyReview.stateInReview');
  if (state === 'CHANGES_REQUESTED') return t('storyReview.stateChanges');
  if (state === 'REJECTED') return t('storyReview.stateRejected');
  if (status === 'ACTIVE') return t('storyReview.stateLive');
  return t('storyReview.stateDraft');
}

/** The reviewer's last word on it (a reason), if any. */
export const lastReason = (history: ReviewStep[]) =>
  [...history].reverse().find((h) => h.reason)?.reason ?? null;

function Draft({ businessId, story }: { businessId: string; story: TeamStory }) {
  const qc = useQueryClient();
  const [caption, setCaption] = useState(story.caption ?? '');
  const [busy, setBusy] = useState(false);
  const reason = lastReason(story.history);
  const refresh = () => qc.invalidateQueries({ queryKey: [TEAM_DRAFTS_KEY, businessId] });

  const run = async (call: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try {
      await call();
      if (done) showAlert(done);
      await refresh();
    } catch (error) {
      showAlert(t('storyTeam.failed'), getApiErrorMessage(error, t('storyTeam.retry')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View testID={`draft-${story.id}`} className="gap-2 rounded-md border border-[#ECECEC] bg-[#FAFAFA] p-2">
      <View className="flex-row items-center justify-between gap-2">
        <Text style={TEXT_DIR} numberOfLines={1} className="flex-1 font-cairo text-[13px] text-[#111111]">
          {story.caption || t('storyReview.noCaption')}
        </Text>
        <Text testID={`draft-state-${story.id}`} className="font-cairo-semibold text-[12px] text-[#15304D]">
          {reviewStateLabel(story.reviewState, story.status)}
        </Text>
      </View>
      {reason ? (
        <Text style={TEXT_DIR} className="font-cairo text-[12px] text-[#B42318]">
          {t('storyReview.reason', { reason })}
        </Text>
      ) : null}
      {story.reviewState === 'CHANGES_REQUESTED' ? (
        <>
          <TextInput
            testID={`draft-caption-${story.id}`}
            className="h-10 rounded-md border border-[#ECECEC] bg-white px-3 font-cairo text-[13px] text-[#111111]"
            style={{ textAlign: INPUT_ALIGN }}
            placeholder={t('storyTeam.captionPlaceholder')}
            placeholderTextColor="#9A9A9A"
            maxLength={200}
            value={caption}
            onChangeText={setCaption}
          />
          <View className="flex-row gap-2">
            <TouchableOpacity
              testID={`draft-resend-${story.id}`}
              disabled={busy}
              onPress={() =>
                void run(() => teamService.submit(businessId, story.id, caption.trim() || undefined), t('storyReview.sentTitle'))
              }
              className="h-9 flex-1 items-center justify-center rounded-full bg-[#15304D]"
            >
              <Text className="font-cairo-semibold text-[13px] text-white">{t('storyReview.resend')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID={`draft-delete-${story.id}`}
              disabled={busy}
              onPress={() => void run(() => teamService.removeStory(businessId, story.id))}
              className="h-9 flex-1 items-center justify-center rounded-full border border-[#B42318] bg-white"
            >
              <Text className="font-cairo-semibold text-[13px] text-[#B42318]">{t('storyReview.delete')}</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : null}
    </View>
  );
}

/** F2: an editor's stories for a business: drafts with their review, and what went out. */
export default function TeamDrafts({ businessId }: { businessId: string }) {
  const drafts = useQuery({
    queryKey: [TEAM_DRAFTS_KEY, businessId],
    queryFn: () => teamService.mine(businessId),
  });
  if (drafts.isLoading) return <ActivityIndicator color="#15304D" />;
  if (!drafts.data?.length) return null;
  return (
    <View className="gap-2">
      <Text style={TEXT_DIR} className="font-cairo-semibold text-[13px] text-[#111111]">
        {t('storyReview.mine')}
      </Text>
      {drafts.data.map((story) => (
        <Draft key={story.id} businessId={businessId} story={story} />
      ))}
    </View>
  );
}
