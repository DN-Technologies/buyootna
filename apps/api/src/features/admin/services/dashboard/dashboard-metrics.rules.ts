import { Prisma } from '@prisma/client';
import { testNumberPrefixes } from '../../../../core/twilio/twilio.service';

/**
 * Change against the comparison period, in % (one decimal). `null` when
 * the comparison is 0: there is no honest percentage then, so the admin
 * shows «جديد» (something where there was nothing) or no change at all.
 */
export function percentChange(
  current: number,
  previous: number,
): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** KWD has 3 decimals (fils); float sums are rounded to them. */
export function roundKwd(amount: number): number {
  return Math.round(amount * 1000) / 1000;
}

/**
 * The App Store review accounts the seed creates
 * (core/demo-data/dev-seed.ts) and that are entered in App Store Connect.
 */
export const APP_REVIEW_ACCOUNT_EMAILS = [
  'reviewer@buyootna.com',
  'office.reviewer@buyootna.com',
];

/**
 * Accounts that aren't real users and stay out of every dashboard number,
 * by the marks the code already has: admins (`isAdmin`), the App Store
 * review accounts, and the QA test numbers (TESTING_SMS_TEST_NUMBERS).
 * A dedicated "internal" mark on users is planned (Super Admin plan P0-5);
 * add it here when it exists.
 */
export function internalAccountsWhere(
  prefixes: string[] = testNumberPrefixes(),
): Prisma.UserWhereInput {
  return {
    OR: [
      { isAdmin: true },
      { email: { in: APP_REVIEW_ACCOUNT_EMAILS } },
      ...prefixes.map((prefix) => ({ phone: { startsWith: prefix } })),
    ],
  };
}
