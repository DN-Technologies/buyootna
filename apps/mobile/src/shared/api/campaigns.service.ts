import type { StoryAudienceChoice } from '@/features/business-stories/audience/audience';
import apiClient from '@/shared/api/api';

// Business Stories E1 «الحملات». 404 while the flag is off.

export type CampaignStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';

export interface CampaignListing {
  id: string;
  type: string;
  category: string;
  location: string;
  coverUrl: string | null;
  // false: closed since it was added (shown flagged)
  active: boolean;
}

export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  status: CampaignStatus;
  // Who its stories start with; null = everyone
  audience: StoryAudienceChoice | null;
  startsAt: string | null;
  endsAt: string | null;
  listings: CampaignListing[];
  storyCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignStory {
  id: string;
  state: 'LIVE' | 'ENDED' | 'SCHEDULED';
  mediaType: 'IMAGE' | 'VIDEO';
  previewUrl: string | null;
  previewUrlExpiresAt: string | null;
  caption: string | null;
  publishedAt: string | null;
  publishAt: string | null;
}

export interface CampaignDetail extends Campaign {
  stories: CampaignStory[];
}

/** What the editor saves; null clears description, audience and dates. */
export interface CampaignInput {
  name: string;
  description: string | null;
  propertyIds: string[];
  audience: StoryAudienceChoice | null;
  startsAt: string | null;
  endsAt: string | null;
}

const BASE = '/business-stories/campaigns';

export const campaignsService = {
  list: async () => (await apiClient.get<Campaign[]>(BASE)).data,
  get: async (id: string) => (await apiClient.get<CampaignDetail>(`${BASE}/${id}`)).data,
  create: async (input: CampaignInput) =>
    (await apiClient.post<CampaignDetail>(BASE, input)).data,
  update: async (id: string, input: CampaignInput) =>
    (await apiClient.patch<CampaignDetail>(`${BASE}/${id}`, input)).data,
  remove: async (id: string) => {
    await apiClient.delete(`${BASE}/${id}`);
  },
};
