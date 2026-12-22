import { useRouter } from 'expo-router';
import { Linking } from 'react-native';

import { UserProfile } from '@/shared/components/profile/types';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { canUseWhatsapp } from '@/shared/utils/helpers/contact';
import { openChatWith } from '@/shared/utils/openChat';
import { openUrlThrottled } from '@/shared/utils/openUrl';

export function normalizeKuwaitPhone(phone: string): string {
  let cleaned = phone.replace(/[^0-9+]/g, '');
  if (
    cleaned.length === 8 &&
    !cleaned.startsWith('+') &&
    !cleaned.startsWith('965')
  ) {
    cleaned = `965${cleaned}`;
  } else if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }
  return cleaned;
}

export function useProfileContact(userProfile?: UserProfile) {
  const router = useRouter();
  const viewerType = useAuthStore((state) => state.activeIdentity?.type);

  const handleWhatsapp = () => {
    if (!userProfile?.phone) {
      showAlert(t('common.notice'), t('sharedUi.noPhone'));
      return;
    }
    const cleaned = normalizeKuwaitPhone(userProfile.phone);
    const url = `whatsapp://send?phone=${cleaned}`;

    openUrlThrottled(url).catch(() => {
      Linking.openURL(`https://wa.me/${cleaned}`).catch(() => {
        showAlert(t('common.error'), t('sharedUi.whatsappFailed'));
      });
    });
  };

  const handleCall = () => {
    if (!userProfile?.phone) {
      showAlert(t('common.notice'), t('sharedUi.noPhone'));
      return;
    }
    const cleaned = userProfile.phone.replace(/[^0-9+]/g, '');
    openUrlThrottled(`tel:${cleaned}`).catch(() => {
      showAlert(t('common.error'), t('discover.callFailed'));
    });
  };

  const handleChat = () => {
    if (!userProfile) return;

    // Opens the chat at once; the chat screen creates the conversation
    openChatWith(router, { recipientId: userProfile.id });
  };

  return {
    // Only between individuals: not to a company or office, nor from one
    canWhatsapp: canUseWhatsapp(viewerType, userProfile?.role),
    handleWhatsapp,
    handleCall,
    handleChat,
  };
}
