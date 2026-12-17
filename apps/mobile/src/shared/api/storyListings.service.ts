import apiClient from '@/shared/api/api';

// Business Stories B6 «تم البيع / تم التأجير» and B5 «تخفيض السعر». 404 while
// the `business-stories` flag is off for the account.

const BASE = '/business-stories/listings';

/** A deal (named by the ad's type on the server), or closed without one. */
export type CloseOutcome = 'DEAL' | 'OTHER';
export type DealReason = 'SOLD' | 'RENTED' | 'EXCHANGED';

export interface ClosedListing {
  reason: DealReason | 'OTHER';
  // The ad's stories still showing
  liveStories: number;
}

/** B5: the ad's recent price drop, worked out by the server. */
export interface PriceDropSuggestion {
  drop: { oldPrice: number; newPrice: number; percent: number } | null;
  // Its own clients who asked about the ad or one like it
  interestedClientIds: string[];
}

export const storyListingsService = {
  priceDrop: async (propertyId: string): Promise<PriceDropSuggestion> => {
    const response = await apiClient.get<PriceDropSuggestion>(`${BASE}/${propertyId}/price-drop`);
    return response.data;
  },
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
