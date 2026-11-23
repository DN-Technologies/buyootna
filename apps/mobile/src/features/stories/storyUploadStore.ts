import { router } from 'expo-router';
import { create } from 'zustand';

import { handleSubscriptionRequired } from '@/features/company/utils/subscriptionRequired';
import { storiesService } from '@/shared/api/stories.service';

import { publishStory, type StoryMedia, storyPublishErrorMessage } from './publishStory';

type Details = { caption?: string; propertyId?: string };

export interface PendingStoryPost {
  id: string;
  kind: StoryMedia['kind'];
  // What the author's ring shows meanwhile (the photo, a video's poster)
  previewUri: string;
  progress: number;
  status: 'uploading' | 'failed';
  error: string | null;
}

interface StoryUploadState {
  post: PendingStoryPost | null;
  // Posts in the background: the composer closes at once (WhatsApp style)
  start: (media: StoryMedia, details: Details, onPosted?: () => void) => boolean;
  retry: () => void;
  discard: () => void;
}

// What a failed post needs to be sent again
let lastJob: { media: StoryMedia; details: Details } | null = null;
// Refreshes the stories once posted (the caller's query client)
let lastPosted: (() => void) | undefined;

const run = (id: string, media: StoryMedia, details: Details) => {
  const set = useStoryUploadStore.setState;
  const mine = () => useStoryUploadStore.getState().post?.id === id;
  void publishStory(storiesService, media, details, (fraction) => {
    if (mine()) set((s) => (s.post ? { post: { ...s.post, progress: fraction } } : s));
  })
    .then(() => {
      if (!mine()) return;
      lastJob = null;
      set({ post: null });
      lastPosted?.();
    })
    .catch((error: unknown) => {
      if (!mine()) return;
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
 * ring shows its progress; a failed one waits there for «إعادة المحاولة»
 * or «حذف». It uploads while the app is open (in the background needs a
 * native module: next build).
 */
export const useStoryUploadStore = create<StoryUploadState>((set, get) => ({
  post: null,
  start: (media, details, onPosted) => {
    if (get().post?.status === 'uploading') return false;
    lastPosted = onPosted;
    const id = `${Date.now()}`;
    lastJob = { media, details };
    set({
      post: {
        id,
        kind: media.kind,
        previewUri: media.kind === 'VIDEO' ? media.poster.uri : media.uri,
        progress: 0,
        status: 'uploading',
        error: null,
      },
    });
    run(id, media, details);
    return true;
  },
  retry: () => {
    const post = get().post;
    if (!post || post.status !== 'failed' || !lastJob) return;
    set({ post: { ...post, status: 'uploading', progress: 0, error: null } });
    run(post.id, lastJob.media, lastJob.details);
  },
  discard: () => {
    lastJob = null;
    set({ post: null });
  },
}));
