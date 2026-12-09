import apiClient from '@/shared/api/api';

// Business Stories B3 «حجز معاينة». 404 while the `business-stories` flag is off for the account.

const BASE = '/business-stories';

/** A weekly window, Kuwait time: minutes after midnight, [start, end). */
export interface ViewingWindow {
  // 0 = Sunday … 6 = Saturday
  weekday: number;
  startMinute: number;
  endMinute: number;
}

export interface ViewingAvailability {
  slotMinutes: number;
  windows: ViewingWindow[];
}

export interface ViewingDay {
  // Kuwait date, YYYY-MM-DD
  date: string;
  weekday: number;
  // Slot starts (ISO, UTC)
  slots: string[];
}

export const viewingsService = {
  availability: async (): Promise<ViewingAvailability> => {
    const response = await apiClient.get<ViewingAvailability>(`${BASE}/viewings/availability`);
    return response.data;
  },
  setAvailability: async (body: ViewingAvailability): Promise<ViewingAvailability> => {
    const response = await apiClient.put<ViewingAvailability>(
      `${BASE}/viewings/availability`,
      body,
    );
    return response.data;
  },
  slots: async (storyId: string): Promise<{ available: boolean; days: ViewingDay[] }> => {
    const response = await apiClient.get<{ available: boolean; days: ViewingDay[] }>(
      `${BASE}/stories/${storyId}/viewing-slots`,
    );
    return response.data;
  },
  book: async (
    storyId: string,
    scheduledAt: string,
  ): Promise<{ conversationId: string; scheduledAt: string }> => {
    const response = await apiClient.post<{ conversationId: string; scheduledAt: string }>(
      `${BASE}/stories/${storyId}/viewings`,
      { scheduledAt },
    );
    return response.data;
  },
};
