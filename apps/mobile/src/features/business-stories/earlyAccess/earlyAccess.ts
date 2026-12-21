import { EARLY_ACCESS_TEXT } from './strings';

/**
 * Business Stories B7 «وصول مبكر»: the chosen clients have the story alone
 * for this long, then a copy goes up for everyone (the server's
 * EARLY_ACCESS_HOURS).
 */
export const EARLY_ACCESS_HOURS = [24, 48, 72] as const;
export type EarlyAccessHours = (typeof EARLY_ACCESS_HOURS)[number];

// The sheet's «لا» (RadioSelectionSheet works on strings)
export const NO_EARLY_ACCESS = 'none';

export const EARLY_ACCESS_OPTIONS = [
  { label: EARLY_ACCESS_TEXT.none, value: NO_EARLY_ACCESS },
  ...EARLY_ACCESS_HOURS.map((h) => ({ label: EARLY_ACCESS_TEXT.hours(h), value: String(h) })),
];

/** The sheet's value back to hours (null = no early access). */
export function hoursFrom(value: string): EarlyAccessHours | null {
  const hours = Number(value);
  return (EARLY_ACCESS_HOURS as readonly number[]).includes(hours)
    ? (hours as EarlyAccessHours)
    : null;
}

/**
 * Whole hours left until the copy goes up for everyone, at least 1; null
 * once it's time (nothing more to show).
 */
export function hoursLeft(publicAt: string | undefined, now: number): number | null {
  if (!publicAt) return null;
  const ms = new Date(publicAt).getTime() - now;
  if (!(ms > 0)) return null;
  return Math.max(1, Math.ceil(ms / 3_600_000));
}
