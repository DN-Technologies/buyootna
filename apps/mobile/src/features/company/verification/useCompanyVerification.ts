import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/shared/store/useAuthStore';

import { MyVerification, verificationService } from './verification.service';

/** What the card's second button shows. */
export type VerificationState =
  | 'none'
  | 'pending'
  | 'changes-requested'
  | 'verified'
  // Verified, the licence expires within 30 days: «تحديث البيانات»
  | 'renewal-due';

export const verificationQueryKey = (identityId?: string) => [
  'company-verification',
  identityId,
];

export function verificationStateOf(
  data: MyVerification | undefined,
): VerificationState {
  // An open request comes first, a renewal's too (the badge stays on)
  switch (data?.request?.status) {
    case 'PENDING':
      return 'pending';
    case 'CHANGES_REQUESTED':
      return 'changes-requested';
    default:
      break;
  }
  if (data?.isVerified) return data.renewalDue ? 'renewal-due' : 'verified';
  return 'none';
}

/** The active company's «طلب التوثيق» and the badge. */
export function useCompanyVerification() {
  const activeIdentity = useAuthStore((state) => state.activeIdentity);
  const identityId =
    // A company or an office (owner: offices are verified like companies)
    activeIdentity?.type === 'COMPANY' || activeIdentity?.type === 'OFFICE'
      ? activeIdentity.id
      : undefined;
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: verificationQueryKey(identityId),
    queryFn: () => verificationService.get(String(identityId)),
    enabled: Boolean(identityId),
  });

  return {
    identityId,
    data: query.data,
    request: query.data?.request ?? null,
    state: verificationStateOf(query.data),
    isLoading: query.isLoading,
    refetch: query.refetch,
    invalidate: () =>
      queryClient.invalidateQueries({
        queryKey: verificationQueryKey(identityId),
      }),
  };
}
