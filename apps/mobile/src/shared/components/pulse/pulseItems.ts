import type { Feather } from '@expo/vector-icons';
import type { Href } from 'expo-router';

import type { PulseItem, PulseTone } from '@/shared/api/pulse.service';
import { t } from '@/shared/i18n';
import type { IdentityType } from '@/shared/store/useAuthStore';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export const PULSE_TONE_COLORS: Record<PulseTone, string> = {
  gold: '#C5A36D',
  amber: '#D97706',
  red: '#BA0003',
};

export interface PulseView {
  icon: FeatherName;
  // The notch: a number or a sign, never words (it's 16pt wide)
  short: string;
  // The quick view's row: what, and what to do about it
  title: string;
  subtitle: string;
  href: Href;
}

const activityTab = (tab: 'ads' | 'offers' | 'alerts'): Href => ({
  pathname: '/(individual)/activity',
  params: { tab },
});

// Where my ads are listed, per profile type
const myAdsHref = (identity: IdentityType): Href =>
  identity === 'OFFICE' ? '/(office)/office-properties' : activityTab('ads');

const companyRequest = (id: string | null): Href =>
  id ? (`/(company)/(requests)/${id}` as Href) : '/(company)/company-requests';

function inDays(days: number) {
  if (days <= 1) return t('pulse.when.tomorrow');
  if (days === 2) return t('pulse.when.in2Days');
  return t('pulse.when.inDays', { days });
}

function expiryTitle(count: number, daysLeft: number) {
  if (count > 1) return t('pulse.adEnds.many', { count });
  if (daysLeft === 0) return t('pulse.adEnds.today');
  if (daysLeft === 1) return t('pulse.adEnds.tomorrow');
  if (daysLeft === 2) return t('pulse.adEnds.in2Days');
  return t('pulse.adEnds.inDays', { daysLeft });
}

const plus = (n: number) => (n > 9 ? '+9' : `+${n}`);

/**
 * What a pulse item says and where it goes, for the notch and quick view;
 * the profile type picks the screens.
 */
export function pulseView(
  item: PulseItem,
  identity: IdentityType = 'INDIVIDUAL',
): PulseView {
  const { count, refId } = item;
  switch (item.kind) {
    case 'requestOffers':
      return {
        icon: 'tag',
        short: plus(count),
        title: count === 1 ? t('pulse.newOfferOnYour') : t('pulse.offersOnYourRequests', { count }),
        subtitle:
          count === 1 ? t('pulse.reviewItAndReply') : t('pulse.reviewThemAndPick'),
        href: refId
          ? { pathname: '/request-details/[id]', params: { id: refId } }
          : activityTab('offers'),
      };
    case 'adExpiring': {
      const daysLeft = item.daysLeft ?? 0;
      return {
        icon: 'clock',
        short: daysLeft === 0 ? '!' : String(daysLeft),
        title: expiryTitle(count, daysLeft),
        subtitle: t('pulse.renewAd'),
        href: myAdsHref(identity),
      };
    }
    case 'alertMatches':
      return {
        icon: 'home',
        short: plus(count),
        title:
          count === 1
            ? t('pulse.newPropertyMatchesYour')
            : t('pulse.newPropertiesMatchYour', { count }),
        subtitle: count === 1 ? t('pulse.seeItBeforeOthers') : t('pulse.seeThemBeforeOthers'),
        href: refId
          ? (`/alert-matches/${refId}` as Href)
          : activityTab('alerts'),
      };
    case 'providerStory':
      return {
        icon: 'play-circle',
        short: count > 1 ? plus(count) : '',
        title:
          count === 1
            ? t('pulse.newStoryFromYour')
            : t('pulse.newStoriesFromYour', { count }),
        subtitle: t('pulse.watchBeforeItGone'),
        href: {
          pathname: '/stories/[authorId]',
          params: { authorId: refId ?? '', source: 'feed' },
        },
      };
    case 'privateRequests':
      return {
        icon: 'briefcase',
        short: plus(count),
        title:
          count === 1 ? t('pulse.privateRequestIsWaiting') : t('pulse.privateRequestsAreWaiting', { count }),
        subtitle: t('pulse.replyBeforeClientPicks'),
        href: companyRequest(refId),
      };
    case 'billing': {
      const overdue = item.daysLeft === undefined;
      return {
        icon: overdue ? 'alert-circle' : 'calendar',
        short: overdue ? '!' : String(item.daysLeft),
        title: overdue
          ? t('pulse.yourSubscriptionNeedsRenewing')
          : t('pulse.yourSubscriptionEnds', { when: inDays(item.daysLeft ?? 0) }),
        subtitle: overdue
          ? t('pulse.renewServices')
          : t('pulse.renewItToContinue'),
        href: '/company-plans' as Href,
      };
    }
    case 'offerAccepted':
      return {
        icon: 'check-circle',
        short: plus(count),
        title: count === 1 ? t('pulse.clientAcceptedYourOffer') : t('pulse.offersAccepted', { count }),
        subtitle: t('pulse.contactClientAndGet'),
        href: companyRequest(refId),
      };
    case 'publicRequests':
      return {
        icon: 'inbox',
        short: plus(count),
        title:
          count === 1
            ? t('pulse.newPublicRequestIn')
            : t('pulse.newPublicRequestsIn', { count }),
        subtitle: t('pulse.beFirstToReply'),
        href: companyRequest(refId),
      };
    case 'adCredits':
      return {
        icon: 'layers',
        short: String(count),
        title: count === 0 ? t('pulse.noAdCredits') : t('pulse.oneAdCreditLeft'),
        subtitle: t('pulse.buyPlanToKeep'),
        href: '/plans',
      };
    case 'myStory': {
      const hours = item.hoursLeft ?? 0;
      return {
        icon: 'eye',
        short: count > 99 ? '99+' : String(count),
        title: t('pulse.storyViews', { count }),
        subtitle:
          hours < 1 ? t('pulse.storyEndsSoon') : t('pulse.storyEndsInHours', { hours }),
        href: {
          pathname: '/stories/[authorId]',
          params: { authorId: refId ?? '', source: 'mine' },
        },
      };
    }
  }
}
