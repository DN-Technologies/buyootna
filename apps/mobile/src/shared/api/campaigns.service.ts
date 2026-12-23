import type { StoryAudienceChoice } from '@/features/business-stories/audience/audience';
import apiClient from '@/shared/api/api';

// Business Stories E1 «الحملات». 404 while the flag is off.

export type CampaignStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';

// E3: what a business can do to a campaign
export type CampaignAction = 'start' | 'pause' | 'resume' | 'complete' | 'archive';

// E2: a story's numbers in the «الأداء» tab. GONE: the story's row is
// gone (about a month after it was published), its numbers were kept
export interface CampaignStoryStats {
  storyId: string;
  mediaType: 'IMAGE' | 'VIDEO';
  publishedAt: string | null;
  state: 'LIVE' | 'ENDED' | 'DELETED' | 'GONE';
  caption: string | null;
  views: number;
  interested: number;
  inquiries: number;
  votes: number;
  viewings: number;
}

export interface CampaignStats {
  reach: number;
  views: number;
  engaged: number;
  engagementRate: number;
  interested: number;
  inquiries: number;
  votes: number;
  viewings: number;
  leads: number;
  qualified: number;
  converted: number;
  stories: CampaignStoryStats[];
}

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
  // E3: what can be done now (the screen's buttons)
  actions: CampaignAction[];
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
  stats: async (id: string) => (await apiClient.get<CampaignStats>(`${BASE}/${id}/stats`)).data,
  act: async (id: string, action: CampaignAction) =>
    (await apiClient.post<CampaignDetail>(`${BASE}/${id}/status`, { action })).data,
  remove: async (id: string) => {
    await apiClient.delete(`${BASE}/${id}`);
  },
};
