import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { contactPhoneService } from '@/shared/api/contactPhone.service';
import { storyInterestService } from '@/shared/api/storyInterest.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

import type { DetailsRequest } from './DetailsRequestSheet';
import { DETAILS_TEXT } from './strings';

const serverMessage = (error: unknown) => {
  const message = (error as { response?: { data?: { message?: unknown } } })?.response?.data
    ?.message;
  return typeof message === 'string' ? message : null;
};

/**
 * Business Stories C2: sending «اطلب تفاصيل» from the story viewer, then
 * the chat with the business opens. The number shown is the one the
 * business would get (the profile's own contact number, or the account's).
 */
export function useStoryDetails(open: boolean, notify: (message: string) => void) {
  const router = useRouter();
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  const [sending, setSending] = useState(false);
  const phone = useQuery({
    queryKey: ['contact-phone', identityId],
    queryFn: contactPhoneService.get,
    enabled: open && !!identityId,
    staleTime: 5 * 60_000,
  });

  const send = async (storyId: string, request: DetailsRequest, onSent: () => void) => {
    setSending(true);
    try {
      const { conversationId } = await storyInterestService.requestDetails(storyId, request);
      onSent();
      notify(DETAILS_TEXT.sent);
      router.push({ pathname: '/chat/[id]', params: { id: conversationId } } as never);
    } catch (error) {
      notify(serverMessage(error) ?? DETAILS_TEXT.failed);
    } finally {
      setSending(false);
    }
  };

  return { phone: phone.data?.effectivePhone ?? null, sending, send };
}
