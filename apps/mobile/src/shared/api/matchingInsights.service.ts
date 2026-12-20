import apiClient from '@/shared/api/api';
import type { MatchCriterionKey } from '@/shared/api/listingMatches.service';

// Business Stories D3 «المطابقة»: counts only, the business's own ads.
// 404 while the `business-stories` flag is off.

export interface CriterionCount {
  key: MatchCriterionKey | 'startDate';
  // Of the matched clients who asked for it
  met: number;
  stated: number;
}

export interface MatchEngagement {
  stories: number;
  // People: sent the story as a match, and of them who…
  sent: number;
  viewed: number;
  interested: number;
  viewings: number;
}

export interface ListingInsight {
  // null: stories about ads that were deleted, together
  listing: {
    id: string;
    type: string;
    category: string;
    location: string;
    active: boolean;
  } | null;
  // Clients it suits now; null when the ad isn't live
  matched: number | null;
  criteria: CriterionCount[];
  // null: no story sent to its matches in the last `days`
  engagement: MatchEngagement | null;
}

export interface MatchingInsights {
  days: number;
  liveTotal: number;
  liveChecked: number;
  listings: ListingInsight[];
}

export const matchingInsightsService = {
  get: async (): Promise<MatchingInsights> => {
    const response = await apiClient.get<MatchingInsights>('/business-stories/matching-insights');
    return response.data;
  },
};
