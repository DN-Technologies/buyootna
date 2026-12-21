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
  personal: 'البيانات الشخصية',
  trades: 'مجال التخصص',
  services: 'الخدمات',
  work: 'تفاصيل العمل',
  portfolio: 'معرض الأعمال',
  identity: 'تحقق الهوية',
  review: 'مراجعة الطلب',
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
  name: 'الاسم الكامل',
  dateOfBirth: 'تاريخ الميلاد',
  avatarUrl: 'الصورة الشخصية',
  avatar: 'الصورة الشخصية',
  mainTrade: 'التخصص الرئيسي',
  trades: 'التخصصات الإضافية',
  services: 'الخدمات',
  serviceAreas: 'مناطق الخدمة',
  experienceYears: 'سنوات الخبرة',
  bio: 'النبذة',
  workingHours: 'مواعيد العمل',
  portfolio: 'معرض الأعمال',
  identityCheck: 'تحقق الهوية',
  civilIdNumber: 'الرقم المدني',
  civilIdExpiry: 'تاريخ انتهاء البطاقة',
  front: 'صورة البطاقة (الوجه)',
  back: 'صورة البطاقة (الخلف)',
  selfie: 'صورة السلفي',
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
  if (!trimmed) return 'الاسم الكامل مطلوب';
  if (trimmed.length < NAME_MIN) return 'الاسم الكامل قصير جداً';
  if (trimmed.length > NAME_MAX) return 'الاسم الكامل طويل جداً';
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
  if (!date) return 'تاريخ الميلاد مطلوب';
  if (ageOn(date, now) < ADULT_AGE) return `يجب أن يكون عمرك ${ADULT_AGE} سنة على الأقل`;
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
  if (!digits) return 'الرقم المدني مطلوب';
  if (!/^\d{12}$/.test(digits)) return 'الرقم المدني يتكون من 12 رقماً';
  return null;
}

export function civilIdExpiryProblem(date: Date | null, now = new Date()): string | null {
  if (!date) return 'تاريخ انتهاء البطاقة مطلوب';
  if (date.getTime() <= now.getTime()) return 'البطاقة المدنية منتهية الصلاحية';
  return null;
}

export function experienceProblem(text: string): string | null {
  if (!text.trim()) return null;
  const n = Number(text);
  if (!Number.isInteger(n) || n < 0 || n > 60) return 'سنوات الخبرة غير صالحة';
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
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

/** «20 مايو 1988». */
export function formatDate(date: Date | null): string {
  if (!date) return '';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}
