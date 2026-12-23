import { t } from '@/shared/i18n';

/** Business Stories C1 «مهتم» (Arabic only for now, kept for translation). */
export const INTEREST_TEXT = {
  button: t('bstories.interest.button'),
  buttonOn: t('bstories.interest.buttonOn'),
  sent: (business: string) => t('bstories.interest.sent', { business }),
  withdrawn: t('bstories.interest.withdrawn'),
  failed: t('bstories.interest.failed'),
  tooMany: t('bstories.interest.tooMany'),
  viewersTab: (n: number) => t('bstories.interest.viewersTab', { n }),
  interestedTab: (n: number) => t('bstories.interest.interestedTab', { n }),
  noneInterested: t('bstories.interest.noneInterested'),
};
