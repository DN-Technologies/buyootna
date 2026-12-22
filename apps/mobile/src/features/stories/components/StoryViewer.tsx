import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import StoryPollSticker from '@/features/business-stories/polls/StoryPollSticker';
import TourChapterChips from '@/features/business-stories/tours/TourChapterChips';
import { useBlockFlow } from '@/shared/hooks/blocks/useBlocks';
import { shareProfile } from '@/shared/utils/helpers/shareProfile';

import { useStoryActions } from '../hooks/useStoryActions';
import { useHighlightMutations } from '../hooks/useStoryHighlights';
import { storyMenuItems } from '../hooks/useStoryMenuItems';
import { useStoryPlayback } from '../hooks/useStoryPlayback';
import { useStoryViewerBusiness } from '../hooks/useStoryViewerBusiness';
import { useStoryViewerChrome } from '../hooks/useStoryViewerChrome';
import {
  type StoryViewerSourceKind,
  useStoryViewerSource,
} from '../hooks/useStoryViewerSource';
import { purgeExpiredStoryFiles } from '../storyCache';
import { releasePreloadedStoryVideo } from '../storyVideoPreload';
import { STORY_VIDEO_FALLBACK_MS } from '../storyViewerConstants';
import type { StoryAuthorType } from '../types';
import StoryFooter from './StoryFooter';
import StoryMedia from './StoryMedia';
import StoryTapZones from './StoryTapZones';
import StoryViewerOverlays from './StoryViewerOverlays';
import StoryViewerTop from './StoryViewerTop';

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
 * useStoryPlayback, reply / report / delete from useStoryActions, the
 * sheets / menu / toast from useStoryViewerChrome, and Business Stories
 * from useStoryViewerBusiness. StoryViewerTop and StoryViewerOverlays draw
 * the header and everything opened over the story.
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
  const chrome = useStoryViewerChrome();
  const { sheets, openSheet, setSheetOpen, setToast } = chrome;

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
  const inOwnHighlight = data.ownHighlight && !!data.highlightId;
  const { update: updateHighlight } = useHighlightMutations();
  const playback = useStoryPlayback({
    authorId,
    authors: data.authors,
    counts: data.counts,
    loading: data.loading,
    fetched: data.fetched,
    refetch: data.refetch,
    isMine,
    paused: chrome.holding || chrome.sheetOpen || replying || chrome.menuOpen,
    close,
  });
  const { position, current, author, progress } = playback;
  const business = useStoryViewerBusiness({ author, isMine, notify: setToast });
  const actions = useStoryActions({
    author,
    current,
    afterDelete: data.refetchMine,
    setReplying,
    notify: setToast,
  });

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
  const menuItems = storyMenuItems({
    isMine,
    inOwnHighlight,
    privateCount,
    onRemoveFromHighlight: removeFromHighlight,
    onAddToHighlight: () => openSheet(sheets.own),
    onDelete: () => openSheet(sheets.delete),
    onBlock: () => openSheet(sheets.block),
    onReport: () => openSheet(sheets.report),
  });

  const pan = Gesture.Pan()
    .runOnJS(true)
    .minDistance(20)
    .onEnd((e) => playback.onSwipe(e.translationX, e.translationY));

  const poll = business.pollsOn && current ? business.polls.pollOf(current.id) : null;
  // Business Stories C3 «الأسئلة»: «اسأل», public answers, the inbox
  const questionsState =
    business.pollsOn && current ? business.questions.stateOf(current.id) : null;
  const footerQuestions =
    questionsState && current
      ? {
          onAsk:
            business.on && questionsState.enabled
              ? () => {
                  business.setAskFor(current.id);
                  openSheet(sheets.ask);
                }
              : undefined,
          publicCount: questionsState.publicCount,
          onPublic: () => {
            business.setAnswersFor(current.id);
            openSheet(sheets.publicAnswers);
          },
          inbox:
            questionsState.mine &&
            (questionsState.enabled || (questionsState.pendingCount ?? 0) > 0)
              ? {
                  pending: questionsState.pendingCount ?? 0,
                  onPress: () => router.push('/questions' as never),
                }
              : undefined,
        }
      : undefined;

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
            seek={playback.seek}
            loaded={playback.loaded}
            failed={playback.failed}
            onReady={playback.onMediaReady}
            onWaiting={playback.onMediaWaiting}
            onError={playback.onMediaError}
          />
          <StoryTapZones onTap={playback.onTap} onHold={chrome.setHolding} />

          <StoryViewerTop
            author={author}
            story={current}
            storyIndex={position.storyIndex}
            progress={progress}
            topInset={insets.top}
            isMine={isMine}
            onClose={close}
            onAdd={() => router.push('/stories/new' as never)}
            // «حذف القصة؟» straight away, without the ⋮ menu
            onDelete={() => openSheet(sheets.delete)}
            onOptions={() => chrome.setMenuOpen(true)}
            onMenuTop={chrome.setMenuTop}
          />

          {/* Business Stories B4: a video tour's rooms, under the header */}
          {current.mediaType === 'VIDEO' && !!current.tour?.chapters.length && (
            <View className="pt-2" pointerEvents="box-none">
              <TourChapterChips
                key={current.id}
                chapters={current.tour.chapters}
                progress={progress}
                durationMs={current.durationMs ?? STORY_VIDEO_FALLBACK_MS}
                onSeek={playback.seekTo}
              />
            </View>
          )}
          {/* Business Stories B2: the story's poll, over the story's middle */}
          <View className="flex-1 justify-center px-8" pointerEvents="box-none">
            {poll && (
              <StoryPollSticker
                poll={poll}
                onVote={(option) => business.polls.vote(current.id, option)}
                onVoters={() => {
                  business.setVotersOf(poll);
                  openSheet(sheets.pollVoters);
                }}
              />
            )}
          </View>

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
                business.on
                  ? () => {
                      business.setDetailsOpen(true);
                      openSheet(sheets.details);
                    }
                  : undefined
              }
              interest={
                business.on
                  ? {
                      on: business.interest.isInterested(current.id),
                      onToggle: () => business.interest.toggle(current.id, author.author.name),
                    }
                  : undefined
              }
              questions={footerQuestions}
              onBookViewing={
                business.on
                  ? () => {
                      business.setViewingFor(current.id);
                      openSheet(sheets.viewing);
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
                        chrome.setViewersFor(current.id);
                        sheets.viewers.current?.present();
                      },
                      onShare: () =>
                        void shareProfile({
                          id: author.author.identityId,
                          type: author.author.type,
                          name: author.author.name,
                        }),
                    }
                  : undefined
              }
            />
          </LinearGradient>
        </View>
      </GestureDetector>

      <StoryViewerOverlays
        chrome={chrome}
        business={business}
        author={author}
        story={current}
        isMine={isMine}
        menuItems={menuItems}
        bottomInset={insets.bottom}
        inOwnHighlight={inOwnHighlight}
        onBlock={() =>
          void block({ identityId: author.author.identityId }).then((error) => {
            if (error) {
              setToast(error);
              setSheetOpen(false);
            } else {
              close();
            }
          })
        }
        onDelete={() => void actions.remove().finally(() => setSheetOpen(false))}
        onReport={(reason, description) => void actions.report(reason, description)}
        onRemoveFromHighlight={removeFromHighlight}
      />
    </View>
  );
}
