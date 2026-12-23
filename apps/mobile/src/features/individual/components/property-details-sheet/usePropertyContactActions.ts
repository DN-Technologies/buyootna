import { useRouter } from 'expo-router';
import { Linking } from 'react-native';

import { track } from '@/shared/analytics/analytics';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import {
  adContactPhone,
  adShowsCall,
  adShowsWhatsapp,
  canUseWhatsapp,
} from '@/shared/utils/helpers/contact';
import { openChatWith } from '@/shared/utils/openChat';
import { openUrlThrottled } from '@/shared/utils/openUrl';
import { PropertyDetailsDto } from '@/types/property';

interface UsePropertyContactActionsOptions {
  property: PropertyDetailsDto | null;
  onClose?: () => void;
  onWhatsAppPress?: () => void;
  onCallPress?: () => void;
  onChatPress?: () => void;
}

/** Call/WhatsApp/chat handlers for the property details sheet's contact bar. */
export function usePropertyContactActions({
  property,
  onClose,
  onWhatsAppPress,
  onCallPress,
  onChatPress,
}: UsePropertyContactActionsOptions) {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
  const viewerType = useAuthStore((state) => state.activeIdentity?.type);

  const handleWhatsApp = () => {
    if (property?.id) track('listing_contact_tapped', { propertyId: property.id, channel: 'whatsapp' });
    if (onWhatsAppPress) {
      onWhatsAppPress();
      return;
    }
    const targetPhone = adContactPhone(property);
    if (!targetPhone) {
      showAlert(t('common.notice'), t('discover.property.noPhone'));
      return;
    }
    const cleanPhone = targetPhone.replace(/[^0-9+]/g, '');
    const waUrl = `whatsapp://send?phone=${cleanPhone}`;
    const webUrl = `https://wa.me/${cleanPhone}`;
    openUrlThrottled(waUrl).catch(() => {
      Linking.openURL(webUrl);
    });
  };

  const handleCall = () => {
    if (property?.id) track('listing_contact_tapped', { propertyId: property.id, channel: 'call' });
    if (onCallPress) {
      onCallPress();
      return;
    }
    const targetPhone = adContactPhone(property);
    if (!targetPhone) {
      showAlert(t('common.notice'), t('discover.property.noPhone'));
      return;
    }
    const cleanPhone = targetPhone.replace(/[^0-9+]/g, '');
    openUrlThrottled(`tel:${cleanPhone}`).catch(() => {
      showAlert(t('common.error'), t('discover.callFailed'));
    });
  };

  const handleChat = () => {
    if (property?.id) track('listing_contact_tapped', { propertyId: property.id, channel: 'chat' });
    if (onChatPress) {
      onChatPress();
      return;
    }
    if (!property?.id || !property?.host?.id) return;

    if (!token) {
      showAlert(t('common.notice'), t('discover.property.loginToChat'));
      return;
    }

    onClose?.();
    // Opens the chat at once; the chat screen creates the conversation
    openChatWith(router, {
      recipientId: property.host.id,
      propertyId: property.id,
    });
  };

  return {
    // Only between individuals: not to a company or office, nor from one;
    // and only if the ad was published with it on («طرق التواصل»)
    canWhatsApp:
      canUseWhatsapp(viewerType, property?.host?.role) &&
      adShowsWhatsapp(property),
    canCall: adShowsCall(property),
    handleWhatsApp,
    handleCall,
    handleChat,
  };
}
