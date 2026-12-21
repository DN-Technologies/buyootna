import { t } from '@/shared/i18n';
export type DeactivateStep = 'intro' | 'reasons' | 'otp';

export const OTP_LENGTH = 6;
export const RESEND_SECONDS = 45;

export const DEACTIVATE_REASONS = [
  { id: 'temp_break', title: t('more.deactivate.reason.break') },
  { id: 'not_using', title: t('more.deactivate.reason.notUsing') },
  { id: 'technical', title: t('more.deactivate.reason.technical') },
  { id: 'other', title: t('more.deactivate.reason.other') },
] as const;

export const OTHER_REASON_ID = 'other';

// How long the account stays off; null = until the user signs in again.
// The API reactivates a timed one on its own when the period ends.
export const DEACTIVATE_DURATIONS = [
  { days: null, title: t('more.deactivate.untilBack') },
  { days: 7, title: t('more.deactivate.days7') },
  { days: 14, title: t('more.deactivate.days14') },
  { days: 30, title: t('more.deactivate.days30') },
] as const;

export type DeactivateDuration = (typeof DEACTIVATE_DURATIONS)[number]['days'];
