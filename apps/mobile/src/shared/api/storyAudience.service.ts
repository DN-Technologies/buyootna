import apiClient from '@/shared/api/api';

// Business Stories A5 «عرض الجمهور»: who a private story would reach now.
// 404 while the `business-stories` flag is off for the account.

export type AudienceReason =
  | { kind: 'all' }
  | { kind: 'client' }
  // D2: picked from the matches of the story's ad
  | { kind: 'match' }
  | { kind: 'list'; listId: string; name: string }
  // A2: brought in by a smart segment
  | { kind: 'segment'; segmentId: string; name: string };

export interface AudiencePerson {
  clientId: string;
  name: string;
  avatarUrl: string | null;
}

export interface AudiencePreview {
  total: number;
  sources: (AudienceReason & { count: number })[];
  members: (AudiencePerson & { reason: AudienceReason })[];
  // People beyond the listed ones (the total counts them)
  more: number;
  excluded: AudiencePerson[];
  // Chosen but outside the app: they can't see stories
  external: AudiencePerson[];
}

export interface AudienceRequest {
  mode: 'ALL_CLIENTS' | 'SELECTED';
  clientIds?: string[];
  listIds?: string[];
  segmentIds?: string[];
  match?: { propertyId: string; clientIds: string[] };
  exclude?: { clientIds: string[]; listIds: string[] };
}

export const storyAudienceService = {
  preview: async (audience: AudienceRequest): Promise<AudiencePreview> => {
    const response = await apiClient.post<AudiencePreview>(
      '/business-stories/audience/preview',
      audience,
    );
    return response.data;
  },
};
