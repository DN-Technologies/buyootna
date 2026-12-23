import { PropSpec } from './analytics-catalogue';

/**
 * The product events the API writes itself (super-admin plan P2-2, D4).
 * The app can't send these: POST /analytics/events only takes the names in
 * analytics-catalogue.ts.
 *
 * Privacy: ids, fixed choices, counts and short codes only, with one
 * exception, the search term. It is stored lower-cased, trimmed and cut at
 * 60 characters, never when it looks like a phone number or an email (see
 * searchTerm), and reports may show a term only in aggregate, once at
 * least 3 people used it (plan D3).
 */

const UPPER_CODE = /^[A-Z][A-Z0-9_]*$/;
const LOWER_CODE = /^[a-z][a-z0-9_]*$/;
// What searchTerm() lets through: one line, no @
const TERM = /^[^@\r\n]{1,60}$/u;

export const SEARCH_TERM_MAX = 60;
// A term is shown in a report only once this many people used it
export const SEARCH_TERM_MIN_PEOPLE = 3;

export const TRACKED_FEATURES = [
  'client_list',
  'segment',
  'viewing_hours',
  'chat_archive',
  'client_book',
] as const;
export type TrackedFeature = (typeof TRACKED_FEATURES)[number];

export const SERVER_EVENTS = {
  search_performed: {
    surface: { type: 'enum', values: ['advanced', 'global'], required: true },
    // The advanced search's tab (sell, rent, companies…)
    tab: { type: 'code', pattern: LOWER_CODE, maxLength: 24 },
    hasQuery: { type: 'boolean', required: true },
    resultCount: { type: 'int', min: 0, max: 10_000_000, required: true },
    term: { type: 'code', pattern: TERM, maxLength: SEARCH_TERM_MAX },
  },
  // Once per viewer per ad per Kuwait day; signed-in viewers only
  listing_viewed: {
    propertyId: { type: 'uuid', required: true },
  },
  payment_attempted: {
    invoiceId: { type: 'uuid' },
    product: {
      type: 'enum',
      values: ['plan', 'subscription', 'feature'],
      required: true,
    },
    method: { type: 'code', pattern: LOWER_CODE, maxLength: 24 },
    // false: the charge could not be created
    created: { type: 'boolean', required: true },
  },
  // Once per invoice per result
  payment_result: {
    invoiceId: { type: 'uuid', required: true },
    status: { type: 'enum', values: ['success', 'failed'], required: true },
    via: { type: 'enum', values: ['redirect', 'webhook'], required: true },
  },
  // One row per batch sent to Expo, not per phone
  push_sent: {
    type: { type: 'code', pattern: UPPER_CODE, maxLength: 40, required: true },
    count: { type: 'int', min: 1, max: 100_000, required: true },
  },
  push_failed: {
    type: { type: 'code', pattern: UPPER_CODE, maxLength: 40, required: true },
    errorCode: {
      type: 'code',
      pattern: /^[A-Za-z0-9_]+$/,
      maxLength: 40,
      required: true,
    },
    count: { type: 'int', min: 1, max: 100_000, required: true },
  },
  // Once per persona per tool per Kuwait day
  feature_used: {
    feature: { type: 'enum', values: TRACKED_FEATURES, required: true },
  },
} as const satisfies Record<string, Record<string, PropSpec>>;

export type ServerEventName = keyof typeof SERVER_EVENTS;
export const SERVER_EVENT_NAMES = Object.keys(
  SERVER_EVENTS,
) as ServerEventName[];

const DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/gu;

/**
 * A search term as it may be stored, or undefined when it may not: empty,
 * or looking like personal data (an @, or 5 or more digits, in Latin or
 * Arabic numerals, as in a phone number or a civil id).
 */
export function searchTerm(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const term = raw
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase()
    .slice(0, SEARCH_TERM_MAX)
    .trim();
  if (!term || term.includes('@')) return undefined;
  if ((term.match(DIGIT) ?? []).length >= 5) return undefined;
  return term;
}

/** A push or notification type as an upper-snake code; else PUSH. */
export function upperCode(value: unknown): string {
  if (typeof value !== 'string') return 'PUSH';
  const code = value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return UPPER_CODE.test(code) ? code : 'PUSH';
}
