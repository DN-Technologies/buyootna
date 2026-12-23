import { t } from '@/shared/i18n';

import type { ProviderProfile } from './api';

/**
 * The provider sign-up's steps, after the phone and its code: one screen
 * each, with «خطوة 7/n» over a bar as in the company sign-up.
 */
export const PROVIDER_STEPS = [
  'personal',
  'trades',
  'services',
  'work',
  'portfolio',
  'identity',
  'review',
] as const;

export type ProviderStep = (typeof PROVIDER_STEPS)[number];

export const STEP_TITLES: Record<ProviderStep, string> = {
  personal: t('providers.stepTitles.personal'),
  trades: t('providers.stepTitles.trades'),
  services: t('providers.stepTitles.services'),
  work: t('providers.stepTitles.work'),
  portfolio: t('providers.stepTitles.portfolio'),
  identity: t('providers.stepTitles.identity'),
  review: t('providers.stepTitles.review'),
};

export const stepNumber = (step: ProviderStep) => PROVIDER_STEPS.indexOf(step) + 1;

/** Whether the civil ID check is ready to be sent (as the API's submit). */
export function identityCheckReady(profile: ProviderProfile | null): boolean {
  const check = profile?.identityCheck;
  if (!check) return false;
  return check.status === 'APPROVED' || (check.status === 'DRAFT' && check.hasImages);
}

/**
 * Where a sign-up left off, from what the server has saved: the app may
 * have been closed half way (GET /providers/me). No profile yet: the start.
 */
export function resumeStep(profile: ProviderProfile | null): ProviderStep {
  if (!profile) return 'personal';
  if (!profile.services.length) return 'services';
  if (!profile.serviceAreas.length) return 'work';
  if (!identityCheckReady(profile)) {
    // The portfolio is optional: once it has photos it was seen
    return profile.portfolio.length || profile.status === 'CHANGES_REQUESTED'
      ? 'identity'
      : 'portfolio';
  }
  return 'review';
}

/** The step where each of the admin's «مطلوب تعديل» fields is fixed. */
const FIELD_STEP: Record<string, ProviderStep> = {
  name: 'personal',
  dateOfBirth: 'personal',
  avatarUrl: 'personal',
  avatar: 'personal',
  mainTrade: 'trades',
  trades: 'trades',
  services: 'services',
  serviceAreas: 'work',
  experienceYears: 'work',
  bio: 'work',
  workingHours: 'work',
  portfolio: 'portfolio',
  identityCheck: 'identity',
  civilIdNumber: 'identity',
  civilIdExpiry: 'identity',
  front: 'identity',
  back: 'identity',
  selfie: 'identity',
};

/** «مطلوب تعديل»: how each field the admin names reads. */
export const FIELD_LABELS: Record<string, string> = {
  name: t('providers.fieldLabels.name'),
  dateOfBirth: t('providers.fieldLabels.dateOfBirth'),
  avatarUrl: t('providers.fieldLabels.avatarUrl'),
  avatar: t('providers.fieldLabels.avatar'),
  mainTrade: t('providers.fieldLabels.mainTrade'),
  trades: t('providers.fieldLabels.trades'),
  services: t('providers.fieldLabels.services'),
  serviceAreas: t('providers.fieldLabels.serviceAreas'),
  experienceYears: t('providers.fieldLabels.experienceYears'),
  bio: t('providers.fieldLabels.bio'),
  workingHours: t('providers.fieldLabels.workingHours'),
  portfolio: t('providers.fieldLabels.portfolio'),
  identityCheck: t('providers.fieldLabels.identityCheck'),
  civilIdNumber: t('providers.fieldLabels.civilIdNumber'),
  civilIdExpiry: t('providers.fieldLabels.civilIdExpiry'),
  front: t('providers.fieldLabels.front'),
  back: t('providers.fieldLabels.back'),
  selfie: t('providers.fieldLabels.selfie'),
  // The admin's general remark
  note: t('providers.fieldLabels.note'),
};

export interface ReviewIssue {
  field: string;
  label: string;
  reason: string;
  step: ProviderStep;
}

/** The admin's { field -> reason } as lines to show, in the steps' order. */
export function reviewIssuesOf(profile: ProviderProfile | null): ReviewIssue[] {
  const all = {
    ...(profile?.reviewIssues ?? {}),
    ...(profile?.identityCheck?.issues ?? {}),
  };
  return Object.entries(all)
    .filter(([, reason]) => typeof reason === 'string' && reason.trim())
    .map(([field, reason]) => ({
      field,
      label: FIELD_LABELS[field] ?? field,
      reason: String(reason),
      step: FIELD_STEP[field] ?? 'review',
    }))
    .sort((a, b) => stepNumber(a.step) - stepNumber(b.step));
}

// --- the fields' checks, with the API's messages ---

export const NAME_MIN = 3;
export const NAME_MAX = 80;
export const ADULT_AGE = 18;

export function nameProblem(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return t('providers.nameRequired');
  if (trimmed.length < NAME_MIN) return t('providers.nameShort');
  if (trimmed.length > NAME_MAX) return t('providers.nameLong');
  return null;
}

/** Years between `date` and `now`, as a birthday counts them. */
export function ageOn(date: Date, now = new Date()): number {
  let age = now.getFullYear() - date.getFullYear();
  const beforeBirthday =
    now.getMonth() < date.getMonth() ||
    (now.getMonth() === date.getMonth() && now.getDate() < date.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export function birthDateProblem(date: Date | null, now = new Date()): string | null {
  if (!date) return t('providers.birthDateRequired');
  if (ageOn(date, now) < ADULT_AGE) return t('providers.minAge', { n: ADULT_AGE });
  return null;
}

/** The civil ID number: 12 digits, Arabic digits and spaces allowed. */
export function normalizeCivilId(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\s/g, '');
}

export function civilIdProblem(text: string): string | null {
  const digits = normalizeCivilId(text);
  if (!digits) return t('providers.civilIdRequired');
  if (!/^\d{12}$/.test(digits)) return t('providers.civilIdLength');
  return null;
}

export function civilIdExpiryProblem(date: Date | null, now = new Date()): string | null {
  if (!date) return t('providers.expiryRequired');
  if (date.getTime() <= now.getTime()) return t('providers.expired');
  return null;
}

export function experienceProblem(text: string): string | null {
  if (!text.trim()) return null;
  const n = Number(text);
  if (!Number.isInteger(n) || n < 0 || n > 60) return t('providers.experienceInvalid');
  return null;
}

/** "YYYY-MM-DD" of a picked date, in the phone's own day. */
export function toDateOnly(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A saved "YYYY-MM-DD…" back as a local date (null: none or unreadable). */
export function fromDateOnly(value: string | null | undefined): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

const MONTHS = [
  t('time.month.january'),
  t('time.month.february'),
  t('time.month.march'),
  t('time.month.april'),
  t('time.month.may'),
  t('time.month.june'),
  t('time.month.july'),
  t('time.month.august'),
  t('time.month.september'),
  t('time.month.october'),
  t('time.month.november'),
  t('time.month.december'),
];

/** «20 مايو 1988». */
export function formatDate(date: Date | null): string {
  if (!date) return '';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}
