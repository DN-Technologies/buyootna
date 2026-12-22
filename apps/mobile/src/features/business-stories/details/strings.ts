import type { DetailsTopic } from '@/shared/api/storyInterest.service';
import { t } from '@/shared/i18n';

/** Business Stories C2 «اطلب تفاصيل» (Arabic only for now). */
export const DETAILS_TEXT = {
  button: t('bstories.details.button'),
  title: t('bstories.details.title'),
  hint: t('bstories.details.hint'),
  name: t('bstories.details.name'),
  phone: t('bstories.details.phone'),
  sharePhone: t('bstories.details.sharePhone'),
  noPhone: t('bstories.details.noPhone'),
  wants: t('bstories.details.wants'),
  note: t('bstories.details.note'),
  notePlaceholder: t('bstories.details.notePlaceholder'),
  send: t('bstories.details.send'),
  sent: t('bstories.details.sent'),
  failed: t('bstories.details.failed'),
  topics: {
    PRICE: t('bstories.details.topics.price'),
    LOCATION: t('bstories.details.topics.location'),
    VIEWING: t('bstories.details.topics.viewing'),
    OTHER: t('bstories.details.topics.other'),
  } satisfies Record<DetailsTopic, string>,
};

export const DETAILS_TOPICS: DetailsTopic[] = ['PRICE', 'LOCATION', 'VIEWING', 'OTHER'];
export const DETAILS_NOTE_MAX = 300;
