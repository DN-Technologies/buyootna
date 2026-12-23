import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openCampaigns } from '@/features/business-stories/campaigns/campaign';
import StudioCampaignsRow from '@/features/business-stories/campaigns/StudioCampaignsRow';
import { useCampaigns } from '@/features/business-stories/campaigns/useCampaigns';
import StudioCollectionsRow from '@/features/business-stories/collections/StudioCollectionsRow';
import { useCollections } from '@/features/business-stories/collections/useCollections';
import ScheduledStorySheet from '@/features/business-stories/scheduling/ScheduledStorySheet';
import ScheduleSheet from '@/features/business-stories/scheduling/ScheduleSheet';
import { SCHEDULE_TEXT } from '@/features/business-stories/scheduling/strings';
import StudioScheduledRow from '@/features/business-stories/scheduling/StudioScheduledRow';
import { useScheduledStories } from '@/features/business-stories/scheduling/useScheduledStories';
import ReelsStudioSection from '@/features/reels/components/ReelsStudioSection';
import type { ScheduledStory } from '@/shared/api/storySchedule.service';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';

import { useMyStories } from '../hooks/useStoriesQueries';
import {
  useHighlightMutations,
  useMyHighlights,
  useStoryArchive,
} from '../hooks/useStoryHighlights';
import HighlightPickerSheet from './HighlightPickerSheet';
import StudioArchiveGrid from './StudioArchiveGrid';
import StudioHighlightsRow from './StudioHighlightsRow';
import StudioLiveRow from './StudioLiveRow';
import { NAVY } from './studioMedia';
import StudioSection from './StudioSection';

/**
 * «الاستوديو» (companies and offices): where the profile makes and keeps its
 * stories. Live ones with their views, those scheduled for later (F3,
 * flag on), its highlights (المميزة) shown on
 * its profile, and the 30-day archive to fill them from.
 */
export default function StoryStudio() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const identityId = useAuthStore((s) => s.activeIdentity?.id ?? '');
  const live = useMyStories();
  const highlights = useMyHighlights();
  const archive = useStoryArchive();
  const pickerSheet = useRef<BottomSheetModal>(null);
  // Business Stories F3 «مجدولة» (flag on only)
  const scheduleOn = useFeatureFlag('business-stories');
  // Business Stories F1 «فريق العمل»
  const teamOn = useFeatureFlag('bstories-team');
  const scheduled = useScheduledStories(scheduleOn);
  // Business Stories E1 «الحملات» (flag on only)
  const campaigns = useCampaigns(scheduleOn);
  const shownCampaigns = openCampaigns(campaigns.data ?? []);
  // F5: «مجموعة قصص»
  const collections = useCollections(scheduleOn);
  const [openScheduled, setOpenScheduled] = useState<ScheduledStory | null>(null);
  const scheduledSheet = useRef<BottomSheetModal>(null);
  const timeSheet = useRef<BottomSheetModal>(null);
  const { reorder } = useHighlightMutations();
  // «ترتيب»: the highlights' ids in their new order, until «تم»
  const [order, setOrder] = useState<string[] | null>(null);
  const savedHighlights = highlights.data?.highlights ?? [];
  const shownHighlights = order
    ? (order
        .map((id) => savedHighlights.find((h) => h.id === id))
        .filter(Boolean) as typeof savedHighlights)
    : savedHighlights;
  const move = (id: string, by: -1 | 1) =>
    setOrder((ids) => {
      const next = [...(ids ?? [])];
      const from = next.indexOf(id);
      const to = from + by;
      if (from < 0 || to < 0 || to >= next.length) return ids;
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  const finishOrder = () => {
    const before = savedHighlights.map((h) => h.id);
    if (order && order.join() !== before.join()) reorder.mutate(order);
    setOrder(null);
  };
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const refetchLive = live.refetch;
  const refetchHighlights = highlights.refetch;
  const refetchArchive = archive.refetch;
  const refetchScheduled = scheduled.query.refetch;
  const refetchCampaigns = campaigns.refetch;
  const refetchCollections = collections.refetch;
  const refresh = useCallback(() => {
    void refetchLive();
    void refetchHighlights();
    void refetchArchive();
    if (scheduleOn) {
      void refetchScheduled();
      void refetchCampaigns();
      void refetchCollections();
    }
  }, [
    refetchLive,
    refetchHighlights,
    refetchArchive,
    refetchScheduled,
    refetchCampaigns,
    refetchCollections,
    scheduleOn,
  ]);
  // Fresh after posting a story or editing a highlight
  useFocusEffect(refresh);

  const stopSelecting = () => {
    setSelecting(false);
    setSelected([]);
  };
  const toggle = (id: string) =>
    setSelected((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );

  return (
    <View className="flex-1">
      <ScrollView
        testID="story-studio"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 + insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={live.isRefetching || highlights.isRefetching}
            onRefresh={refresh}
            tintColor={NAVY}
          />
        }
      >
        <StudioSection title={t('stories.studio.live')} hint={t('stories.studio.liveHint')}>
          <StudioLiveRow
            stories={live.data?.stories ?? []}
            identityId={identityId}
            onDeleted={() => {
              void refetchLive();
              void refetchArchive();
            }}
          />
        </StudioSection>

        {scheduleOn && scheduled.items.length > 0 && (
          <StudioSection title={SCHEDULE_TEXT.section} hint={SCHEDULE_TEXT.sectionHint}>
            <StudioScheduledRow
              items={scheduled.items}
              onOpen={(story) => {
                setOpenScheduled(story);
                scheduledSheet.current?.present();
              }}
            />
          </StudioSection>
        )}

        {scheduleOn && campaigns.isSuccess && (
          <StudioSection
            title={t('storyCampaigns.section')}
            hint={t('storyCampaigns.sectionHint')}
            action={
              shownCampaigns.length
                ? {
                    label: t('storyCampaigns.seeAll'),
                    onPress: () => router.push('/campaigns' as never),
                    testID: 'studio-campaigns-all',
                  }
                : undefined
            }
          >
            <StudioCampaignsRow campaigns={shownCampaigns} />
          </StudioSection>
        )}

        {scheduleOn && collections.isSuccess && (
          <StudioSection title={t('storyCollections.section')} hint={t('storyCollections.sectionHint')}>
            <StudioCollectionsRow collections={collections.data} />
          </StudioSection>
        )}

        {scheduleOn && teamOn && (
          <StudioSection title={t('storyTeam.studioRow')} hint={t('storyTeam.studioHint')}>
            <TouchableOpacity
              testID="studio-team"
              accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => router.push('/stories/team' as never)}
              className="h-10 flex-row items-center justify-center gap-2 rounded-full border border-[#15304D]"
            >
              <Feather name="users" size={16} color="#15304D" />
              <Text className="font-cairo-semibold text-[13px] text-[#15304D]">{t('storyTeam.title')}</Text>
            </TouchableOpacity>
          </StudioSection>
        )}

        <ReelsStudioSection identityId={identityId} />

        <StudioSection
          title={t('stories.studio.highlights')}
          hint={order ? t('stories.studio.reorderHint') : t('stories.studio.highlightsHint')}
          action={
            savedHighlights.length > 1
              ? {
                  label: order ? t('common.done') : t('stories.studio.reorder'),
                  onPress: order
                    ? finishOrder
                    : () => setOrder(savedHighlights.map((h) => h.id)),
                  testID: 'studio-reorder',
                }
              : undefined
          }
        >
          <StudioHighlightsRow
            highlights={shownHighlights}
            identityId={identityId}
            reordering={!!order}
            onMove={move}
          />
        </StudioSection>

        <StudioSection
          title={t('stories.studio.archive')}
          hint={t('stories.studio.archiveHint')}
          action={
            archive.stories.length
              ? {
                  label: selecting ? t('common.cancel') : t('stories.studio.select'),
                  onPress: selecting ? stopSelecting : () => setSelecting(true),
                  testID: 'studio-select',
                }
              : undefined
          }
        >
          <StudioArchiveGrid
            stories={archive.stories}
            identityId={identityId}
            selecting={selecting}
            selected={selected}
            onToggle={toggle}
          />
          {archive.hasNextPage && (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => void archive.fetchNextPage()}
              className="mt-3 items-center py-2"
            >
              {archive.isFetchingNextPage ? (
                <ActivityIndicator color={NAVY} />
              ) : (
                <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
                  {t('stories.studio.showMore')}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </StudioSection>
      </ScrollView>

      {selecting && selected.length > 0 && (
        <View
          className="absolute inset-x-4"
          style={{ bottom: 110 + insets.bottom }}
        >
          <TouchableOpacity
            testID="studio-add-to-highlight"
            accessibilityRole="button"
            activeOpacity={0.85}
            onPress={() => pickerSheet.current?.present()}
            className="h-[50px] items-center justify-center rounded-full"
            style={{ backgroundColor: NAVY }}
          >
            <Text className="font-cairo-bold text-[15px] leading-[24px] text-white">
              {t('stories.highlight.addCount', { n: selected.length })}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <HighlightPickerSheet ref={pickerSheet} storyIds={selected} onDone={stopSelecting} />
      {scheduleOn && (
        <>
          <ScheduledStorySheet
            ref={scheduledSheet}
            story={openScheduled}
            busy={scheduled.reschedule.isPending || scheduled.cancel.isPending}
            onChangeTime={() => {
              scheduledSheet.current?.dismiss();
              timeSheet.current?.present();
            }}
            onCancel={(id) => scheduled.cancel.mutate(id)}
          />
          <ScheduleSheet
            ref={timeSheet}
            testID="reschedule-sheet"
            // Opens on its time; a new one each story (key)
            key={openScheduled?.id ?? 'none'}
            value={openScheduled?.publishAt ?? null}
            confirmLabel={(when) => `${SCHEDULE_TEXT.changeTime}: ${when}`}
            onChange={(publishAt) => {
              if (openScheduled) {
                scheduled.reschedule.mutate({ id: openScheduled.id, publishAt });
              }
            }}
          />
        </>
      )}
    </View>
  );
}
