import apiClient from '@/shared/api/api';

// Business Stories C1 «مهتم» and C2 «اطلب تفاصيل». 404 while the `business-stories` flag is off
// for the account.

const BASE = '/business-stories/stories';

export type DetailsTopic = 'PRICE' | 'LOCATION' | 'VIEWING' | 'OTHER';

export interface InterestedPerson {
  identityId: string;
  name: string;
  avatarUrl: string | null;
  at: string;
}

export const storyInterestService = {
  /** Which of these stories the active profile tapped «مهتم» on. */
  mine: async (storyIds: string[]): Promise<string[]> => {
    if (storyIds.length === 0) return [];
    const response = await apiClient.get<{ storyIds: string[] }>(`${BASE}/interest`, {
      params: { storyIds: storyIds.join(',') },
    });
    return response.data.storyIds;
  },
  express: async (storyId: string): Promise<void> => {
    await apiClient.post(`${BASE}/${storyId}/interest`);
  },
  withdraw: async (storyId: string): Promise<void> => {
    await apiClient.delete(`${BASE}/${storyId}/interest`);
  },
  /**
   * C2 «اطلب تفاصيل»: one chat message to the business with the story and
   * its listing; `sent` is false when the same request went less than a
   * minute ago (the chat opens again).
   */
  requestDetails: async (
    storyId: string,
    body: { topics: DetailsTopic[]; note?: string; sharePhone: boolean },
  ): Promise<{ conversationId: string; sent: boolean }> => {
    const response = await apiClient.post<{ conversationId: string; sent: boolean }>(
      `${BASE}/${storyId}/details`,
      body,
    );
    return response.data;
  },
  /** «المهتمون»: the author's own story only. */
  interested: async (
    storyId: string,
  ): Promise<{ total: number; people: InterestedPerson[] }> => {
    const response = await apiClient.get<{ total: number; people: InterestedPerson[] }>(
      `${BASE}/${storyId}/interested`,
    );
    return response.data;
  },
};
