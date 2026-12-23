import type { StoryUploadRequest, StoryUploadSlot } from '@/features/stories/types';
import apiClient from '@/shared/api/api';

const BASE = '/business-stories/collections';

export interface CollectionStory {
  id: string;
  propertyId: string | null;
  state: 'LIVE' | 'ENDED' | 'DELETED';
  views: number;
  interested: number;
}

/** Business Stories F5: a published «مجموعة», with its combined numbers. */
export interface StoryCollection {
  id: string;
  title: string;
  publishedAt: string;
  campaignId: string | null;
  views: number;
  interested: number;
  inquiries: number;
  viewings: number;
  stories: CollectionStory[];
}

export interface PublishCollectionBody {
  title: string;
  items: { storyId: string; propertyId: string; caption?: string }[];
  audience?: unknown;
  campaignId?: string;
}

export const collectionsService = {
  list: async () => (await apiClient.get<StoryCollection[]>(BASE)).data,
  /** Upload slots for every story, in order (replaces any pending upload). */
  uploads: async (items: StoryUploadRequest[]) =>
    (
      await apiClient.post<{ collectionId: string; slots: StoryUploadSlot[] }>(`${BASE}/uploads`, {
        items,
      })
    ).data,
  /** All of them live together, or none. */
  publish: async (id: string, body: PublishCollectionBody) =>
    (await apiClient.post<StoryCollection>(`${BASE}/${id}/publish`, body)).data,
};
