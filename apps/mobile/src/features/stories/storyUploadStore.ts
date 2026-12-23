import { router } from 'expo-router';
import { create } from 'zustand';

import type { StoryAudienceChoice } from '@/features/business-stories/audience/audience';
import { handleSubscriptionRequired } from '@/features/company/utils/subscriptionRequired';
import { storiesService } from '@/shared/api/stories.service';
import type { StoryPollInput } from '@/shared/api/storyPolls.service';
import { storyScheduleService } from '@/shared/api/storySchedule.service';
import type { StoryOverlay } from '@/shared/api/templates.service';

import {
  publishStory,
  StoryCancelledError,
  type StoryMedia,
  storyPublishErrorMessage,
} from './publishStory';

type Details = {
  caption?: string;
  propertyId?: string;
  // Business Stories A1: a private story's audience
  audience?: StoryAudienceChoice;
  // Business Stories B2 «استطلاع»
  poll?: StoryPollInput;
  // Business Stories C3 «الأسئلة»
  questionsEnabled?: boolean;
  // Business Stories B5 «تخفيض السعر»
  priceDrop?: boolean;
  // Business Stories B7 «وصول مبكر» (private only)
  earlyAccessHours?: number;
  // Business Stories B8 «فرصة استثمارية»
  investment?: { rent: number; period: 'MONTHLY' | 'YEARLY' };
  // Business Stories F3 «جدولة»: published then by the server (ISO)
  publishAt?: string;
  // Business Stories E1 «ضمن حملة»
  campaignId?: string;
  // Business Stories F4 «قالب»
  overlay?: StoryOverlay;
};

export interface PendingStoryPost {
  id: string;
  kind: StoryMedia['kind'];
  // What the author's ring shows meanwhile (the photo, a video's poster)
  previewUri: string;
  // The picked photo or video itself, and its caption: the story can be
  // opened while it posts (WhatsApp style, /stories/pending)
  mediaUri: string;
  caption: string | null;
  // F3: uploading a story to be published later (ISO), not now
  publishAt?: string | null;
  progress: number;
  // preparing: the video is being compressed (before its upload)
  status: 'preparing' | 'uploading' | 'failed';
  error: string | null;
}

/** Being compressed or uploaded: another story waits for it. */
export const storyPostBusy = (post: PendingStoryPost | null | undefined) =>
  post?.status === 'preparing' || post?.status === 'uploading';

interface StoryUploadState {
  post: PendingStoryPost | null;
  // Posts in the background: the composer closes at once (WhatsApp style)
  // `prepare` (a video to compress) runs first, after the composer closed
  start: (
    media: StoryMedia,
    details: Details,
    onPosted?: () => void,
    prepare?: () => Promise<StoryMedia>,
  ) => boolean;
  retry: () => void;
  discard: () => void;
  // «إلغاء» while it's being prepared or uploaded: nothing gets posted
  cancel: () => void;
}

// What a failed post needs to be sent again (a prepared video is kept, so a
// retry doesn't compress it again)
let lastJob: {
  media: StoryMedia;
  details: Details;
  prepare?: () => Promise<StoryMedia>;
} | null = null;
let postCount = 0;
// Stops the upload under way («إلغاء النشر»)
let abort: AbortController | null = null;
// Refreshes the stories once posted (the caller's query client)
let lastPosted: (() => void) | undefined;

const run = (
  id: string,
  media: StoryMedia,
  details: Details,
  prepare?: () => Promise<StoryMedia>,
) => {
  const set = useStoryUploadStore.setState;
  const controller = new AbortController();
  abort = controller;
  const mine = () => useStoryUploadStore.getState().post?.id === id;
  const send = (toSend: StoryMedia) =>
    publishStory(
      { ...storiesService, schedule: storyScheduleService.schedule },
      toSend,
      details,
      (fraction) => {
        if (mine()) set((s) => (s.post ? { post: { ...s.post, progress: fraction } } : s));
      },
      Date.now,
      controller.signal,
    );
  // A video to compress first; then (or straight away) the upload
  const job = prepare
    ? prepare().then((prepared) => {
        if (!mine()) return undefined;
        lastJob = { media: prepared, details };
        set((s) => (s.post ? { post: { ...s.post, status: 'uploading' } } : s));
        return send(prepared);
      })
    : send(media);
  void job
    .then(() => {
      if (!mine()) return;
      lastJob = null;
      set({ post: null });
      lastPosted?.();
    })
    .catch((error: unknown) => {
      if (!mine() || error instanceof StoryCancelledError) return;
      // No subscription: the plans screen, and nothing left to retry
      if (handleSubscriptionRequired(error, router)) {
        lastJob = null;
        set({ post: null });
        return;
      }
      set((s) =>
        s.post
          ? { post: { ...s.post, status: 'failed', error: storyPublishErrorMessage(error) } }
          : s,
      );
    });
};

/**
 * The story being posted. One at a time: while it uploads the author's
 * ring shows its progress and it can be cancelled («إلغاء»); a failed one
 * waits there for «إعادة المحاولة» or «حذف». It uploads while the app is open (in the background needs a
 * native module: next build).
 */
export const useStoryUploadStore = create<StoryUploadState>((set, get) => ({
  post: null,
  start: (media, details, onPosted, prepare) => {
    if (storyPostBusy(get().post)) return false;
    lastPosted = onPosted;
    // Never reused: one cancelled and one started in the same millisecond
    // shared an id, and the old one ending marked the new one failed
    postCount += 1;
    const id = `${Date.now()}-${postCount}`;
    lastJob = { media, details, prepare };
    set({
      post: {
        id,
        kind: media.kind,
        previewUri: media.kind === 'VIDEO' ? media.poster.uri : media.uri,
        mediaUri: media.uri,
        caption: details.caption?.trim() || null,
        publishAt: details.publishAt ?? null,
        progress: 0,
        status: prepare ? 'preparing' : 'uploading',
        error: null,
      },
    });
    run(id, media, details, prepare);
    return true;
  },
  retry: () => {
    const post = get().post;
    if (!post || post.status !== 'failed' || !lastJob) return;
    const { media, details, prepare } = lastJob;
    set({
      post: { ...post, status: prepare ? 'preparing' : 'uploading', progress: 0, error: null },
    });
    run(post.id, media, details, prepare);
  },
  discard: () => {
    lastJob = null;
    set({ post: null });
  },
  cancel: () => {
    if (!storyPostBusy(get().post)) return;
    // Stops the transfer and deletes what went up (publishStory). A video
    // being compressed can't be stopped (native), but isn't uploaded after
    abort?.abort();
    lastJob = null;
    set({ post: null });
  },
}));
