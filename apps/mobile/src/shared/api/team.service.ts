import type { StoryUploadRequest, StoryUploadSlot } from '@/features/stories/types';
import apiClient from '@/shared/api/api';

export type TeamRole = 'MANAGER' | 'EDITOR';

export interface TeamMember {
  id: string;
  role: TeamRole;
  status: 'INVITED' | 'ACTIVE';
  name: string | null;
  phone: string;
  joinedAt: string | null;
  storiesPublished: number;
}

export interface TeamEvent {
  action: 'INVITED' | 'ACCEPTED' | 'DECLINED' | 'ROLE_CHANGED' | 'REMOVED' | 'LEFT';
  role: TeamRole | null;
  memberId: string;
  byOwner: boolean;
  createdAt: string;
}

export interface Team {
  members: TeamMember[];
  events: TeamEvent[];
}

export interface Membership {
  id: string;
  status: 'INVITED' | 'ACTIVE';
  role: TeamRole;
  business: { id: string; type: 'COMPANY' | 'OFFICE'; name: string; logoUrl: string | null };
}

const TEAM = '/business-stories/team';
const MINE = '/business-stories/memberships';

/** Business Stories F1 «فريق العمل» (both behind `bstories-team`). */
export const teamService = {
  // The owner, on its company or office persona
  get: async () => (await apiClient.get<Team>(TEAM)).data,
  invite: async (phone: string, role: TeamRole) =>
    (await apiClient.post<{ sent: true }>(`${TEAM}/invites`, { phone, role })).data,
  changeRole: async (memberId: string, role: TeamRole) =>
    (await apiClient.patch<Team>(`${TEAM}/members/${memberId}`, { role })).data,
  remove: async (memberId: string) => (await apiClient.delete<Team>(`${TEAM}/members/${memberId}`)).data,

  // The member, on any persona
  memberships: async () => (await apiClient.get<Membership[]>(MINE)).data,
  accept: async (id: string) => (await apiClient.post<Membership[]>(`${MINE}/${id}/accept`)).data,
  decline: async (id: string) => (await apiClient.post<Membership[]>(`${MINE}/${id}/decline`)).data,
  leave: async (id: string) => (await apiClient.delete<Membership[]>(`${MINE}/${id}`)).data,

  // A manager posting for the business
  upload: async (businessId: string, body: StoryUploadRequest) =>
    (await apiClient.post<StoryUploadSlot>(`${TEAM}/${businessId}/uploads`, body)).data,
  publish: async (businessId: string, storyId: string, caption?: string) =>
    (
      await apiClient.post<{ id: string }>(
        `${TEAM}/${businessId}/stories/${storyId}/publish`,
        caption ? { caption } : {},
      )
    ).data,
};
