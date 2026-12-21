import { BadRequestException } from '@nestjs/common';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Business Stories F3 «جدولة» limits (docs/business-stories/decisions.md 66–). */
export const SCHEDULE_LIMITS = {
  // At least this far ahead: a sooner time is just «نشر»
  minLeadMs: 5 * MINUTE_MS,
  // At most this far ahead
  maxAheadMs: 30 * DAY_MS,
  // Waiting at once, per company or office
  maxScheduled: 30,
  // Published later than this after its time (the server was down), it
  // fails instead: an evening offer shouldn't go out the next morning
  maxLateMs: 6 * HOUR_MS,
  // How long one API instance holds a story it's publishing
  claimMs: 2 * MINUTE_MS,
  // Runs that ended without an answer (a crash, the database away) before
  // it fails
  maxAttempts: 5,
  // Stories claimed per batch, and batches per tick
  batch: 20,
  batchesPerTick: 5,
  // A failed one stays in «مجدولة» (with why) this long
  failedShownMs: DAY_MS,
} as const;

export const SCHEDULE_TEXT = {
  tooSoon: 'اختر وقتاً بعد 5 دقائق على الأقل',
  tooFar: 'يمكن الجدولة حتى 30 يوماً مقدماً',
  tooMany: 'لديك 30 قصة مجدولة، وهو الحد الأقصى',
  notScheduled: 'القصة ليست مجدولة',
  publishing: 'القصة تُنشر الآن',
  published: 'نُشرت القصة بالفعل',
  failedTitle: 'تعذر نشر قصتك المجدولة',
};

/** Why a scheduled story wasn't published, as its author reads it. */
export const FAILURE_TEXT = {
  late: 'فات موعد نشرها بأكثر من 6 ساعات',
  unavailable: 'جدولة القصص غير متاحة لحسابك الآن',
  account: 'الحساب موقوف',
  approval: 'الحساب غير معتمد للنشر',
  subscription: 'انتهى اشتراك شركتك',
  limit: 'وصلت للحد الأقصى من القصص وقت النشر',
  listing: 'الإعلان المرتبط بها لم يعد متاحاً',
  priceDrop: 'لم يعد على الإعلان تخفيض في السعر',
  investment: 'الإعلان المرتبط بها لم يعد إعلان بيع نشطاً',
  audience: 'لم يعد في الجمهور المختار أحد يمكنه مشاهدتها',
  original: 'حُذفت القصة الأصلية قبل أن تصبح للجميع',
  error: 'حدث خطأ أثناء النشر',
} as const;

export type FailureReason = keyof typeof FAILURE_TEXT;

/** The story-level failureReason for a scheduled story: `schedule:<why>`. */
export const failureCode = (reason: FailureReason) => `schedule:${reason}`;

export function failureOf(
  failureReason: string | null,
): { reason: FailureReason; message: string } | null {
  const reason = failureReason?.startsWith('schedule:')
    ? (failureReason.slice('schedule:'.length) as FailureReason)
    : null;
  if (!reason || !(reason in FAILURE_TEXT)) return null;
  return { reason, message: FAILURE_TEXT[reason] };
}

/** The time asked for, checked: 5 minutes to 30 days from now (400 otherwise). */
export function checkPublishAt(value: string, now: Date): Date {
  const at = new Date(value);
  if (Number.isNaN(at.getTime())) {
    throw new BadRequestException(SCHEDULE_TEXT.tooSoon);
  }
  if (at.getTime() < now.getTime() + SCHEDULE_LIMITS.minLeadMs) {
    throw new BadRequestException(SCHEDULE_TEXT.tooSoon);
  }
  if (at.getTime() > now.getTime() + SCHEDULE_LIMITS.maxAheadMs) {
    throw new BadRequestException(SCHEDULE_TEXT.tooFar);
  }
  return at;
}

/** A failure the scheduler records on the story (FAILED, with why). */
export class ScheduleFailure extends Error {
  constructor(readonly reason: FailureReason) {
    super(reason);
  }
}
