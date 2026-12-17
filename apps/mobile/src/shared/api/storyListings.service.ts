import apiClient from '@/shared/api/api';

// Business Stories B6 «تم البيع / تم التأجير». 404 while the
// `business-stories` flag is off for the account.

const BASE = '/business-stories/listings';

/** A deal (named by the ad's type on the server), or closed without one. */
export type CloseOutcome = 'DEAL' | 'OTHER';
export type DealReason = 'SOLD' | 'RENTED' | 'EXCHANGED';

export interface ClosedListing {
  reason: DealReason | 'OTHER';
  // The ad's stories still showing
  liveStories: number;
}

export const storyListingsService = {
  close: async (propertyId: string, outcome: CloseOutcome): Promise<ClosedListing> => {
    const response = await apiClient.post<ClosedListing>(`${BASE}/${propertyId}/close`, {
      outcome,
    });
    return response.data;
  },
  deleteStories: async (propertyId: string): Promise<void> => {
    await apiClient.delete(`${BASE}/${propertyId}/stories`);
  },
};
