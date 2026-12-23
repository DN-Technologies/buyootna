import { useRouter } from 'expo-router';
import { Linking, Share } from 'react-native';

import { track } from '@/shared/analytics/analytics';
import { normalizeKuwaitPhone } from '@/shared/hooks/providers/useProfileContact';
import { t } from '@/shared/i18n';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import {
  adContactPhone,
  adShowsCall,
  adShowsWhatsapp,
  canUseWhatsapp,
} from '@/shared/utils/helpers/contact';
import {
  getArabicCategoryLabel,
  getArabicTypeLabel,
} from '@/shared/utils/helpers/property';
import { propertyLink } from '@/shared/utils/helpers/siteLinks';
import { openChatWith } from '@/shared/utils/openChat';
import { openUrlThrottled } from '@/shared/utils/openUrl';
import { PropertyDetailsDto } from '@/types/property';

interface UsePropertyActionsOptions {
  property?: PropertyDetailsDto | null;
  guardAction: (action: () => void | Promise<void>) => Promise<void>;
  toggleFavorite: (propertyId: string) => Promise<void>;
}

/**
 * The publisher's profile. Each account type has its own: an office's ad
 * opened the company profile, which can't load an office: «تعذر تحميل
 * بيانات الشركة» (QA). Null without a publisher.
 */
export function hostProfileRoute(
  host?: { id?: string; role?: string | null } | null,
): string | null {
  if (!host?.id) return null;
  if (host.role === 'OFFICE') return `/office/${host.id}`;
  if (host.role === 'COMPANY') return `/company/${host.id}`;
  return `/profile/${host.id}`;
}

export function usePropertyActions({
  property,
  guardAction,
  toggleFavorite,
}: UsePropertyActionsOptions) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const viewerType = useAuthStore((state) => state.activeIdentity?.type);

  const handleWhatsapp = () => {
    if (property?.id) track('listing_contact_tapped', { propertyId: property.id, channel: 'whatsapp' });
    // The ad's own WhatsApp number when the advertiser gave one
    const phone = property?.whatsappNumber || adContactPhone(property);
    if (!phone) {
      showAlert(t('common.notice'), t('discover.property.noPhone'));
      return;
    }
    const cleaned = normalizeKuwaitPhone(phone);
    const url = `whatsapp://send?phone=${cleaned}`;

    openUrlThrottled(url).catch(() => {
      const webUrl = `https://wa.me/${cleaned}`;
      Linking.openURL(webUrl).catch(() => {
        showAlert(t('common.error'), t('sharedUi.whatsappFailed'));
      });
    });
  };

  const handleCall = () => {
    if (property?.id) track('listing_contact_tapped', { propertyId: property.id, channel: 'call' });
    const phone = adContactPhone(property);
    if (!phone) {
      showAlert(t('common.notice'), t('discover.property.noPhone'));
      return;
    }
    const cleaned = phone.replace(/[^0-9+]/g, '');
    const url = `tel:${cleaned}`;

    openUrlThrottled(url).catch(() => {
      showAlert(t('common.error'), t('discover.callFailed'));
    });
  };

  const handleChat = () => {
    if (!property) return;
    track('listing_contact_tapped', { propertyId: property.id, channel: 'chat' });

    guardAction(() => {
      const hostId = property.host?.id;
      if (hostId && user && user.id === hostId) {
        showAlert(t('common.notice'), t('sharedUi.property.ownAd'));
        return;
      }
      if (!hostId) {
        showAlert(t('common.notice'), t('sharedUi.property.noAdvertiser'));
        return;
      }
      // Opens the chat at once; the chat screen creates the conversation
      openChatWith(router, { recipientId: hostId, propertyId: property.id });
    });
  };

  const handleShare = async () => {
    if (!property) return;
    track('listing_shared', { propertyId: property.id });
    const displayTitle = `${getArabicCategoryLabel(property.category)} ${getArabicTypeLabel(property.type)}`;
    try {
      await Share.share({
        title: displayTitle,
        message: t('property.shareMessage', {
          title: displayTitle,
          price: property.price,
          location: property.location,
          link: propertyLink(property.id),
        }),
      });
    } catch (error) {
      console.error('Error sharing property:', error);
    }
  };

  const handleFavoriteToggle = () => {
    if (!property) return;
    guardAction(async () => {
      await toggleFavorite(property.id);
    });
  };

  const handleHostPress = () => {
    const route = hostProfileRoute(property?.host);
    if (route) router.push(route as never);
  };

  // Opened first (a notification, a shared link, a chat card) the ad page
  // has nothing under it, and router.back() silently did nothing: go home
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      resetToIdentityHome(useAuthStore.getState().activeIdentity?.type);
    }
  };

  return {
    // Only between individuals: not to a company or office (even if the ad
    // carries a number), nor from one
    canWhatsapp:
      canUseWhatsapp(viewerType, property?.host?.role) &&
      adShowsWhatsapp(property),
    // «طرق التواصل»: an ad published without «اتصال» shows only the rest
    canCall: adShowsCall(property),
    handleWhatsapp,
    handleCall,
    handleChat,
    handleShare,
    handleFavoriteToggle,
    handleHostPress,
    handleBack,
  };
}
