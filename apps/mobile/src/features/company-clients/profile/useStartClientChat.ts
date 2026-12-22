import { useRouter } from 'expo-router';
import { useState } from 'react';

import { handleSubscriptionRequired } from '@/features/company/utils/subscriptionRequired';
import { chatService } from '@/shared/api/chat.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

/** «ابدأ المحادثة» with an app client; one tap at a time. */
export function useStartClientChat(clientIdentityId: string | null | undefined) {
  const router = useRouter();
  const [opening, setOpening] = useState(false);

  const startChat = async () => {
    if (!clientIdentityId || opening) return;
    setOpening(true);
    try {
      const conversation = await chatService.createConversation(clientIdentityId);
      router.push(`/chat/${conversation.id}` as never);
    } catch (e: any) {
      if (!handleSubscriptionRequired(e, router))
        showAlert(t('common.notice'), getApiErrorMessage(e, t('companyApp.chatFailed')));
    } finally {
      setOpening(false);
    }
  };

  return { startChat, opening };
}
