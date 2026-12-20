import apiClient from '@/shared/api/api';

// Business Stories D2 «عملاء مطابقون»: the business's own clients one of its
// live ads suits. 404 while the `business-stories` flag is off.

export type MatchCriterionKey =
  | 'type'
  | 'location'
  | 'category'
  | 'price'
  | 'areaSize'
  | 'beds'
  | 'baths'
  | 'floors'
  | 'years';

export interface ClientMatch {
  clientId: string;
  name: string;
  avatarUrl: string | null;
  // What the business noted on them, or a search they share with it
  source: 'recorded' | 'shared';
  // Everything they asked for, met or not
  criteria: { key: MatchCriterionKey; met: boolean }[];
  matched: number;
  stated: number;
}

export interface ListingMatches {
  total: number;
  // Suited too, but not in the app: they can't see stories
  outsideApp: number;
  // Best first; at most 200 of the total
  matches: ClientMatch[];
}

export const listingMatchesService = {
  get: async (propertyId: string): Promise<ListingMatches> => {
    const response = await apiClient.get<ListingMatches>(
      `/business-stories/listings/${propertyId}/matches`,
    );
    return response.data;
  },
};
