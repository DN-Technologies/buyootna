import apiClient from '@/shared/api/api';

// Business Stories F3 «جدولة». 404 while the `business-stories` flag is off
// for the account.

const BASE = '/business-stories/stories';

/** One story in «مجدولة»: waiting, or failed with why. */
export interface ScheduledStory {
  id: string;
  status: 'SCHEDULED' | 'FAILED';
  // UTC; shown in Kuwait time
  publishAt: string;
  mediaType: 'IMAGE' | 'VIDEO';
  // The photo or the video's poster; null once failed (its files are gone)
  previewUrl: string | null;
  previewUrlExpiresAt: string | null;
  caption: string | null;
  linked: boolean;
  private: boolean;
  poll: boolean;
  questions: boolean;
  priceDrop: boolean;
  // B8 «فرصة استثمارية»
  investment?: boolean;
  // B4 «جولة فيديو»
  tour?: boolean;
  // B7: goes live with «وصول مبكر» / is the copy for everyone of one
  earlyAccess?: boolean;
  publicCopy?: boolean;
  failure: { reason: string; message: string } | null;
}

export interface ScheduledStories {
  items: ScheduledStory[];
  limits: { maxScheduled: number; maxDaysAhead: number; minLeadMinutes: number };
}

export const storyScheduleService = {
  /** Instead of publishing an uploaded story: the publish body plus when. */
  schedule: async (
    storyId: string,
    body: Record<string, unknown> & { publishAt: string },
  ): Promise<ScheduledStory> => {
    const response = await apiClient.post<ScheduledStory>(`${BASE}/${storyId}/schedule`, body);
    return response.data;
  },
  list: async (): Promise<ScheduledStories> => {
    const response = await apiClient.get<ScheduledStories>(`${BASE}/scheduled`);
    return response.data;
  },
  reschedule: async (storyId: string, publishAt: string): Promise<ScheduledStory> => {
    const response = await apiClient.patch<ScheduledStory>(`${BASE}/${storyId}/schedule`, {
      publishAt,
    });
    return response.data;
  },
  /** Deletes a waiting story with its files; a failed one leaves the list. */
  cancel: async (storyId: string): Promise<void> => {
    await apiClient.delete(`${BASE}/${storyId}/schedule`);
  },
};
