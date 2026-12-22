// The Stories API's shapes (apps/api/src/features/stories/dto)

import type { InvestmentFigures } from '@/features/business-stories/investment/investment';
import type { TourChapter } from '@/features/business-stories/tours/tour';

export type StoryAuthorType = 'COMPANY' | 'OFFICE';

export interface StoryAuthor {
  identityId: string;
  type: StoryAuthorType;
  name: string;
  logoUrl: string | null;
  isVerified: boolean;
  // A company's specialty, or «مكتب عقاري» (feed only; older APIs omit it)
  subtitle?: string | null;
}

/** A profile's ring in a list: GET /stories/rings */
export interface StoryRingSummary {
  identityId: string;
  hasUnseen: boolean;
  partial: boolean;
}

export interface StoryPropertyLink {
  id: string;
  type: string;
  category: string;
  location: string;
  coverUrl: string | null;
  // The listing card (Business Stories B1); only sent while the
  // `business-stories` flag is on for this account
  price?: number | null;
  areaSize?: number | null;
  beds?: number | null;
  baths?: number | null;
  // B5: on a live «تخفيض السعر» story, the price before the drop
  oldPrice?: number;
  // B8 «فرصة استثمارية»: the expected rent and the server's yield (estimates)
  investment?: InvestmentFigures;
  // B6: no longer on the market (sent without the fields above)
  closed?: 'SOLD' | 'RENTED' | 'EXCHANGED' | 'UNAVAILABLE';
}

export interface ViewerStory {
  id: string;
  // Business Stories B4 «جولة فيديو»: a video's rooms, sorted by time
  tour?: { chapters: TourChapter[] };
  mediaType: 'IMAGE' | 'VIDEO';
  // Signed, short-lived (15 minutes at most)
  mediaUrl: string;
  posterUrl: string | null;
  urlExpiresAt: string;
  width: number | null;
  height: number | null;
  durationMs: number | null;
  caption: string | null;
  property: StoryPropertyLink | null;
  publishedAt: string;
  expiresAt: string;
  viewed: boolean;
  // Business Stories B7 «وصول مبكر»: on a private story only; a copy goes up
  // for everyone then («حصري لك» for its members until then)
  publicAt?: string;
}

export interface StoryAuthorStories {
  author: StoryAuthor;
  followed: boolean;
  hasUnseen: boolean;
  firstUnseenIndex: number;
  stories: ViewerStory[];
}

export interface FeedAuthor extends StoryAuthorStories {
  latestPublishedAt: string;
}

export interface StoryFeedPage {
  snapshotAt: string;
  authors: FeedAuthor[];
  nextCursor: string | null;
}

/** The author's own story, with how many profiles viewed it. */
export interface AuthorStory extends ViewerStory {
  viewCount: number;
  // Business Stories A1: only on a private story (absent = everyone)
  audience?: 'ALL_CLIENTS' | 'SELECTED';
  // How many people it was published for
  audienceCount?: number;
}

export interface MyStories {
  stories: AuthorStory[];
}

/** The author's own stories of the last 30 days, live and past, newest first. */
export interface StoryArchivePage {
  stories: AuthorStory[];
  nextCursor: string | null;
}

/** المميزة: a named collection of an author's stories on its profile. */
export interface StoryHighlight {
  id: string;
  title: string;
  // The cover story's photo or video poster
  coverUrl: string | null;
  coverStoryId: string | null;
  // In their order
  stories: ViewerStory[];
}

export interface StoryHighlights {
  highlights: StoryHighlight[];
}

export interface StoryHighlightInput {
  title?: string;
  coverStoryId?: string | null;
  // Replaces its stories and their order
  storyIds?: string[];
}

/** Where to PUT a story photo (every header is part of the signature). */
export interface StoryUploadTarget {
  method: 'PUT';
  url: string;
  headers: Record<string, string>;
}

export interface StoryUploadSlot {
  storyId: string;
  uploadUrlExpiresAt: string;
  publishBefore: string;
  media: StoryUploadTarget;
  // Video stories: where the poster goes
  poster?: StoryUploadTarget;
}

/** What POST /stories/uploads is told about the files. */
export type StoryUploadRequest =
  | { mediaType: 'IMAGE'; contentType: StoryPhotoType; sizeBytes: number }
  | {
      mediaType: 'VIDEO';
      contentType: StoryVideoType;
      sizeBytes: number;
      poster: { contentType: 'image/jpeg'; sizeBytes: number };
    };

export interface StoryViewerEntry {
  identityId: string;
  type: 'INDIVIDUAL' | 'COMPANY' | 'OFFICE';
  name: string;
  avatarUrl: string | null;
  isVerified: boolean;
  viewedAt: string;
}

export interface StoryViewersPage {
  total: number;
  viewers: StoryViewerEntry[];
  nextCursor: string | null;
}

export type StoryPhotoType = 'image/jpeg' | 'image/png' | 'image/webp';
export type StoryVideoType = 'video/mp4' | 'video/quicktime';
