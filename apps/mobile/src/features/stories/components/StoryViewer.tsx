import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TrashOutlineIcon, WarningTriangleIcon } from '@/assets/icons/activity';
import { StarIcon } from '@/assets/icons/more';
import DetailsRequestSheet from '@/features/business-stories/details/DetailsRequestSheet';
import { useStoryDetails } from '@/features/business-stories/details/useStoryDetails';
import { useStoryInterest } from '@/features/business-stories/interest/useStoryInterest';
import ConfirmActionSheet from '@/features/individual/components/activity/offers/ConfirmActionSheet';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { BLOCK_CONSEQUENCES, useBlockFlow } from '@/shared/hooks/blocks/useBlocks';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { shareProfile } from '@/shared/utils/helpers/shareProfile';

import { useStoryActions } from '../hooks/useStoryActions';
import { useHighlightMutations } from '../hooks/useStoryHighlights';
import { useStoryPlayback } from '../hooks/useStoryPlayback';
import {
  type StoryViewerSourceKind,
  useStoryViewerSource,
} from '../hooks/useStoryViewerSource';
import { purgeExpiredStoryFiles } from '../storyCache';
import { releasePreloadedStoryVideo } from '../storyVideoPreload';
import type { StoryAuthorType } from '../types';
import OwnStoryOptionsSheet from './OwnStoryOptionsSheet';
import StoryFooter from './StoryFooter';
import StoryHeader from './StoryHeader';
import StoryMedia from './StoryMedia';
import StoryOptionsMenu, { MENU_RED, type StoryMenuItem } from './StoryOptionsMenu';
import StoryProgressBars from './StoryProgressBars';
import StoryTapZones from './StoryTapZones';
import StoryToast from './StoryToast';
import StoryViewerSheets from './StoryViewerSheets';

export {
  STORY_IMAGE_MS,
  STORY_LINK_MARGIN_MS,
  STORY_VIDEO_FALLBACK_MS,
  STORY_VIEW_AFTER_MS,
} from '../storyViewerConstants';

interface StoryViewerProps {
  authorId: string;
  // From the tray (swipe on to the next authors), one author's profile, or
  // the author's own stories
  source: StoryViewerSourceKind;
  // Opened from a «القصص» segment: swipes stay in it
  feedType?: StoryAuthorType;
  // archive: the story to open at; highlight: which one
  storyId?: string;
  highlightId?: string;
}

/**
 * The full-screen stories viewer. Story media is cached in memory only
 * (never on disk) so it doesn't outlive the story on the phone. Data comes
 * from useStoryViewerSource, what's on screen and its clock from
 * useStoryPlayback, and reply / report / delete from useStoryActions.
 */
export default function StoryViewer({
  authorId,
  source,
  feedType,
  storyId,
  highlightId,
}: StoryViewerProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const reportSheet = useRef<BottomSheetModal>(null);
  const viewersSheet = useRef<BottomSheetModal>(null);
  const deleteSheet = useRef<BottomSheetModal>(null);
  const ownSheet = useRef<BottomSheetModal>(null);
  const blockSheet = useRef<BottomSheetModal>(null);
  // ⋮: the WhatsApp-style menu, under the header (QA: the app's alert opened
  // behind the full-screen story)
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuTop, setMenuTop] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const [holding, setHolding] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [viewersFor, setViewersFor] = useState<string | null>(null);

  // Story files kept on the phone go once their story has expired; a
  // buffered next video isn't kept after the viewer closes
  useEffect(() => {
    void purgeExpiredStoryFiles();
    return () => releasePreloadedStoryVideo();
  }, []);

  const close = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);

  // A reply on its way (opening the chat) pauses the story
  const [replying, setReplying] = useState(false);

  const { block } = useBlockFlow();

  const data = useStoryViewerSource(authorId, source, {
    feedType,
    storyId,
    highlightId,
  });
  // The author looking at its own stories (live, archive, a highlight of
  // its own): delete and highlight them, no reply, report or view recording
  const isMine = source === 'mine' || source === 'archive' || data.ownHighlight;
  // Its views: live and archived stories (a highlight shows none)
  const showsViews = source === 'mine' || source === 'archive';
  const { update: updateHighlight } = useHighlightMutations();
  const playback = useStoryPlayback({
    authorId,
    authors: data.authors,
    counts: data.counts,
    loading: data.loading,
    fetched: data.fetched,
    refetch: data.refetch,
    isMine,
    paused: holding || sheetOpen || replying || menuOpen,
    close,
  });
  const { position, current, author, progress } = playback;
  // Business Stories C1 «مهتم» on someone else's stories (flag on)
  const bstoriesOn = useFeatureFlag('business-stories');
  const interest = useStoryInterest(
    (author?.stories ?? []).map((s) => s.id),
    bstoriesOn && !isMine,
    setToast,
  );
  // Business Stories C2 «اطلب تفاصيل»: its sheet keeps the story paused
  const detailsSheet = useRef<BottomSheetModal>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const details = useStoryDetails(detailsOpen, setToast);
  const { displayName } = useIdentity();
  const actions = useStoryActions({
    author,
    current,
    afterDelete: data.refetchMine,
    setReplying,
    notify: setToast,
  });

  // A sheet opened from the menu keeps the story paused until it closes
  const openSheet = (sheet: React.RefObject<BottomSheetModal | null>) => {
    setSheetOpen(true);
    sheet.current?.present();
  };

  const removeFromHighlight = () => {
    if (!author || !current || !data.highlightId) return;
    const rest = author.stories.map((s) => s.id).filter((id) => id !== current.id);
    setSheetOpen(true);
    updateHighlight.mutate(
      { id: data.highlightId, input: { storyIds: rest } },
      { onSettled: () => setSheetOpen(false) },
    );
    // The last one out: nothing left to play
    if (rest.length === 0) close();
  };

  // Business Stories A1: a private story of the author's own
  const privateCount = isMine && current ? data.privateCountOf(current.id) : undefined;
  const menuItems: StoryMenuItem[] = (
    isMine
    ? ([
        data.ownHighlight && data.highlightId
          ? {
              key: 'remove-highlight',
              label: 'إزالة من المميزة',
              icon: <Feather name="minus-circle" size={20} color="#FFFFFF" />,
              onPress: removeFromHighlight,
            }
          : // A private story can't go on the public profile
            privateCount === undefined
            ? {
                key: 'add-highlight',
                label: 'إضافة إلى المميزة',
                icon: <StarIcon color="#FFFFFF" size={20} />,
                onPress: () => openSheet(ownSheet),
              }
            : null,
        {
          key: 'delete',
          label: 'حذف القصة',
          icon: <TrashOutlineIcon color={MENU_RED} size={20} />,
          destructive: true,
          onPress: () => openSheet(deleteSheet),
        },
      ] as (StoryMenuItem | null)[])
    : ([
        {
          key: 'block',
          label: 'حظر الحساب',
          icon: <Feather name="user-x" size={20} color="#FFFFFF" />,
          onPress: () => openSheet(blockSheet),
        },
        {
          key: 'report',
          label: 'إبلاغ عن القصة',
          icon: <Feather name="alert-triangle" size={20} color={MENU_RED} />,
          destructive: true,
          onPress: () => openSheet(reportSheet),
        },
      ] as StoryMenuItem[])
  ).filter((item): item is StoryMenuItem => item !== null);

  const pan = Gesture.Pan()
    .runOnJS(true)
    .minDistance(20)
    .onEnd((e) => playback.onSwipe(e.translationX, e.translationY));

  if (!current || !author || !position) {
    return (
      <View className="flex-1 items-center justify-center bg-black" testID="story-loading">
        <StatusBar style="light" />
        <ActivityIndicator color="#FFFFFF" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black" testID="story-viewer">
      <StatusBar style="light" />
      <GestureDetector gesture={pan}>
        <View className="flex-1">
          <StoryMedia
            story={current}
            playing={playback.running}
            restartKey={playback.restart}
            loaded={playback.loaded}
            failed={playback.failed}
            onReady={playback.onMediaReady}
            onWaiting={playback.onMediaWaiting}
            onError={playback.onMediaError}
          />
          <StoryTapZones onTap={playback.onTap} onHold={setHolding} />

          <LinearGradient
            colors={['rgba(0,0,0,0.55)', 'transparent']}
            pointerEvents="box-none"
            style={{ paddingTop: insets.top + 8, paddingHorizontal: 12, paddingBottom: 24 }}
            // The menu opens just under ⋮ (the gradient's padding below)
            onLayout={(e) => setMenuTop(e.nativeEvent.layout.height - 16)}
          >
            <View className="gap-3" pointerEvents="box-none">
              <StoryProgressBars
                count={author.stories.length}
                current={position.storyIndex}
                progress={progress}
              />
              <StoryHeader
                author={author.author}
                publishedAt={current.publishedAt}
                onClose={close}
                own={
                  isMine
                    ? { onAdd: () => router.push('/stories/new' as never) }
                    : undefined
                }
                onOptions={() => setMenuOpen(true)}
              />
            </View>
          </LinearGradient>

          <View className="flex-1" pointerEvents="none" />

          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.6)']}
            pointerEvents="box-none"
            style={{ paddingBottom: insets.bottom + 12, paddingHorizontal: 16, paddingTop: 24 }}
          >
            <StoryFooter
              story={current}
              replying={replying}
              onReply={() => void actions.reply()}
              onRequestDetails={
                bstoriesOn && !isMine
                  ? () => {
                      setDetailsOpen(true);
                      openSheet(detailsSheet);
                    }
                  : undefined
              }
              interest={
                bstoriesOn && !isMine
                  ? {
                      on: interest.isInterested(current.id),
                      onToggle: () => interest.toggle(current.id, author.author.name),
                    }
                  : undefined
              }
              onOpenProperty={(id) => router.push(`/property/${id}` as never)}
              own={
                showsViews
                  ? {
                      viewCount: data.viewCountOf(current.id),
                      privateCount,
                      onViewers: () => {
                        setSheetOpen(true);
                        setViewersFor(current.id);
                        viewersSheet.current?.present();
                      },
                      onShare: () => void shareProfile(author.author.name),
                    }
                  : undefined
              }
            />
          </LinearGradient>
        </View>
      </GestureDetector>

      <StoryOptionsMenu
        visible={menuOpen}
        top={menuTop}
        items={menuItems}
        onClose={closeMenu}
      />
      <StoryToast message={toast} bottom={insets.bottom + 96} onHide={hideToast} />
      {bstoriesOn && !isMine && (
        <DetailsRequestSheet
          ref={detailsSheet}
          name={displayName}
          phone={details.phone}
          sending={details.sending}
          onSend={(request) =>
            void details.send(current.id, request, () => detailsSheet.current?.dismiss())
          }
          onDismiss={() => {
            setDetailsOpen(false);
            setSheetOpen(false);
          }}
        />
      )}

      {!isMine && (
        <ConfirmActionSheet
          ref={blockSheet}
          variant="danger"
          icon={<WarningTriangleIcon color="#15304D" />}
          iconBackground="#F9FAFE"
          title={`حظر ${author.author.name}؟`}
          description={BLOCK_CONSEQUENCES}
          confirmLabel="حظر"
          onConfirm={() =>
            void block({ identityId: author.author.identityId }).then((error) => {
              if (error) {
                setToast(error);
                setSheetOpen(false);
              } else {
                close();
              }
            })
          }
          onCancel={() => setSheetOpen(false)}
        />
      )}

      <StoryViewerSheets
        isMine={isMine}
        viewersSheet={viewersSheet}
        deleteSheet={deleteSheet}
        reportSheet={reportSheet}
        viewersFor={viewersFor}
        onViewersClosed={() => {
          setViewersFor(null);
          setSheetOpen(false);
        }}
        onDelete={() => void actions.remove().finally(() => setSheetOpen(false))}
        onReport={(reason, description) => void actions.report(reason, description)}
        onDismiss={() => setSheetOpen(false)}
      />
      {isMine && (
        <OwnStoryOptionsSheet
          ref={ownSheet}
          storyId={current.id}
          inHighlight={data.ownHighlight && !!data.highlightId}
          // Opened from the ⋮ menu at «إضافة إلى المميزة»
          startAt="pick"
          onRemoveFromHighlight={removeFromHighlight}
          // Opened once the options have closed; still paused meanwhile
          onDelete={() => deleteSheet.current?.present()}
          onDismiss={() => setSheetOpen(false)}
        />
      )}
    </View>
  );
}
