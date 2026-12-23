import { verificationRoutes } from '@/features/company/verification/verificationRoutes';
import type {
  AppNotification,
  NotificationType,
} from '@/shared/api/notifications.service';

// «طلب التوثيق» notices, and the page each opens
const VERIFICATION_PAGE: Partial<
  Record<NotificationType, 'more' | 'complete' | 'renew'>
> = {
  // «حسابك موثق بنجاح»: the More tab, with the badge
  IDENTITY_APPROVED: 'more',
  // Sent back: «استكمال بيانات طلب التوثيق»
  IDENTITY_REJECTED: 'complete',
  IDENTITY_EDIT_REQUESTED: 'complete',
  // «جدّد رخصة شركتك»: the renewal form
  IDENTITY_LICENSE_EXPIRING: 'renew',
};

/** Notices opened as the persona they're for (see openAsPersona). */
export const opensAsPersona = (type: NotificationType) =>
  type === 'REQUEST_RECEIVED' ||
  type === 'AD_EXPIRING' ||
  type === 'STORY_LISTING_CLOSED' ||
  type === 'PREFERENCES_SHARED' ||
  type === 'STORY_SCHEDULE_FAILED' ||
  type === 'CAMPAIGN_UPDATE' ||
  // F2: a draft waiting for the owner, opened as the business
  type === 'STORY_REVIEW_REQUEST' ||
  type in VERIFICATION_PAGE;

/**
 * Screen a notification opens when tapped, or null if it only marks read.
 * `identityTypeOf` names the account type of the persona a notice is for
 * (a «طلب التوثيق» notice opens the company's or the office's page).
 */
export function getNotificationRoute(
  notification: AppNotification,
  identityTypeOf?: (identityId: string) => string | undefined,
): string | null {
  const page = VERIFICATION_PAGE[notification.type];
  if (page) {
    // The API names it (newer notices); older ones by the persona's type
    const sent = notification.data?.route;
    if (typeof sent === 'string' && sent.startsWith('/')) return sent;
    const type = notification.identityId
      ? identityTypeOf?.(notification.identityId)
      : undefined;
    if (type !== 'COMPANY' && type !== 'OFFICE') return null;
    return verificationRoutes(type === 'OFFICE')[page];
  }
  if (notification.type === 'ALERT_MATCH' && notification.data?.propertyId) {
    return `/property/${notification.data.propertyId}`;
  }
  // A company answered: the request with its offers
  if (notification.type === 'REQUEST_REPLY' && notification.data?.requestId) {
    return `/request-details/${notification.data.requestId}`;
  }
  // A request sent to the company/office: it, on the company's side (opened
  // as the persona it was sent to, see openAsPersona)
  if (notification.type === 'REQUEST_RECEIVED' && notification.data?.requestId) {
    return `/(company)/(requests)/${notification.data.requestId}`;
  }
  // A comment on the company's or office's reel: that reel
  if (notification.type === 'REEL_COMMENT' && notification.data?.reelId) {
    return `/reels?startId=${notification.data.reelId}`;
  }
  // The office's ads about to end: «عقارات المكتب»
  if (notification.type === 'AD_EXPIRING') {
    return '/(office)/office-properties';
  }
  // An ad expired under its live story: that story, to delete or keep.
  // A customer shared their searches: their client page, or what they
  // shared (to add them or ignore)
  // A scheduled story couldn't go out: a new story (its files are gone)
  // A campaign started or ended on its own: the campaign
  // An invite to a business's team: «فرق العمل», on any persona
  if (
    notification.type === 'STORY_LISTING_CLOSED' ||
    notification.type === 'PREFERENCES_SHARED' ||
    notification.type === 'STORY_SCHEDULE_FAILED' ||
    notification.type === 'CAMPAIGN_UPDATE' ||
    notification.type === 'TEAM_INVITE' ||
    notification.type === 'STORY_REVIEW_REQUEST' ||
    notification.type === 'STORY_REVIEW_RESULT'
  ) {
    const route = notification.data?.route;
    return typeof route === 'string' && route.startsWith('/') ? route : null;
  }
  // Security alert: open Active Devices so an unknown device can be removed
  if (notification.type === 'NEW_DEVICE_LOGIN') {
    return '/devices';
  }
  return null;
}
