import { useQuery } from '@tanstack/react-query';

import { teamService } from '@/shared/api/team.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

export const TEAM_KEY = 'story-team';
export const MEMBERSHIPS_KEY = 'story-memberships';

/** The owner's «فريق العمل» (its company or office persona). */
export function useTeam() {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: [TEAM_KEY, identityId],
    queryFn: teamService.get,
    enabled: !!identityId,
  });
}

/** The account's invites and teams (any persona). */
export function useMemberships() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: [MEMBERSHIPS_KEY, userId],
    queryFn: teamService.memberships,
    enabled: !!userId,
  });
}
