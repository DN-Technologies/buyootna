/**
 * The product events the app may send (super-admin plan P2-1, D4). Unknown
 * names and unknown or wrong properties are refused, event by event.
 *
 * Privacy: no free text. Every property is a boolean, a fixed choice, an
 * id, a bounded number or a short code matching a strict pattern, so a
 * message, a search term, a name, a phone number or an email can't be
 * sent. The app keeps a copy of the names (apps/mobile
 * src/shared/analytics/catalogue.ts); analytics-catalogue.spec.ts checks the
 * two lists match.
 */

export type PropSpec =
  | { type: 'boolean'; required?: boolean }
  | { type: 'enum'; values: readonly string[]; required?: boolean }
  | { type: 'uuid'; required?: boolean }
  | { type: 'int'; min: number; max: number; required?: boolean }
  | { type: 'number'; min: number; max: number; required?: boolean }
  | { type: 'code'; pattern: RegExp; maxLength: number; required?: boolean };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Expo Router route patterns, e.g. /(tabs)/properties/[id]; never ids
const ROUTE = /^\/[a-z0-9_\-/[\]().]*$/i;
// Notification types are upper snake case codes, e.g. NEW_MESSAGE
const UPPER_CODE = /^[A-Z][A-Z0-9_]*$/;

export const IDENTITY_TYPES = [
  'INDIVIDUAL',
  'COMPANY',
  'OFFICE',
  'PROVIDER',
] as const;
export const PLATFORMS = ['ios', 'android', 'web'] as const;

export const ANALYTICS_EVENTS = {
  app_opened: {
    coldStart: { type: 'boolean', required: true },
  },
  screen_viewed: {
    screen: { type: 'code', pattern: ROUTE, maxLength: 120, required: true },
  },
  signup_started: {
    method: {
      type: 'enum',
      values: ['phone', 'email', 'apple', 'google'],
      required: true,
    },
  },
  listing_contact_tapped: {
    propertyId: { type: 'uuid', required: true },
    channel: {
      type: 'enum',
      values: ['call', 'whatsapp', 'chat'],
      required: true,
    },
  },
  listing_shared: {
    propertyId: { type: 'uuid', required: true },
  },
  plans_viewed: {
    audience: {
      type: 'enum',
      values: ['individual', 'company', 'office', 'provider'],
      required: true,
    },
  },
  checkout_started: {
    product: {
      type: 'enum',
      values: ['package', 'feature', 'subscription', 'plan'],
      required: true,
    },
    // KWD, 3 decimals
    amount: { type: 'number', min: 0, max: 100_000 },
  },
  notification_opened: {
    type: { type: 'code', pattern: UPPER_CODE, maxLength: 40, required: true },
    from: { type: 'enum', values: ['push', 'list'], required: true },
  },
} as const satisfies Record<string, Record<string, PropSpec>>;

export type AnalyticsEventName = keyof typeof ANALYTICS_EVENTS;
export const ANALYTICS_EVENT_NAMES = Object.keys(
  ANALYTICS_EVENTS,
) as AnalyticsEventName[];

export type PropValue = string | number | boolean;

export type CheckResult =
  | { ok: true; props: Record<string, PropValue> }
  | { ok: false; reason: string };

// Own keys only: 'toString' or '__proto__' are not events
const isEventName = (name: string): name is AnalyticsEventName =>
  (ANALYTICS_EVENT_NAMES as string[]).includes(name);

function checkValue(spec: PropSpec, value: unknown): PropValue | undefined {
  switch (spec.type) {
    case 'boolean':
      return typeof value === 'boolean' ? value : undefined;
    case 'enum':
      return typeof value === 'string' && spec.values.includes(value)
        ? value
        : undefined;
    case 'uuid':
      return typeof value === 'string' && UUID.test(value)
        ? value.toLowerCase()
        : undefined;
    case 'int':
      return typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= spec.min &&
        value <= spec.max
        ? value
        : undefined;
    case 'number':
      return typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= spec.min &&
        value <= spec.max
        ? Math.round(value * 1000) / 1000
        : undefined;
    case 'code':
      return typeof value === 'string' &&
        value.length <= spec.maxLength &&
        spec.pattern.test(value)
        ? value
        : undefined;
  }
}

/** The event's properties as the catalogue allows them, or why not. */
export function checkEvent(name: string, props: unknown): CheckResult {
  if (!isEventName(name)) return { ok: false, reason: 'unknown_event' };
  return checkProps(ANALYTICS_EVENTS[name], props);
}

/** `props` against one event's property specs (app and server events). */
export function checkProps(
  specs: Record<string, PropSpec>,
  props: unknown,
): CheckResult {
  const given =
    props === undefined || props === null
      ? {}
      : typeof props === 'object' && !Array.isArray(props)
        ? (props as Record<string, unknown>)
        : null;
  if (given === null) return { ok: false, reason: 'bad_props' };
  const out: Record<string, PropValue> = {};
  for (const key of Object.keys(given)) {
    if (!Object.prototype.hasOwnProperty.call(specs, key))
      return { ok: false, reason: `unknown_prop:${key}` };
  }
  for (const [key, spec] of Object.entries(specs)) {
    const value = given[key];
    if (value === undefined || value === null) {
      if (spec.required) return { ok: false, reason: `missing_prop:${key}` };
      continue;
    }
    const checked = checkValue(spec, value);
    if (checked === undefined) return { ok: false, reason: `bad_prop:${key}` };
    out[key] = checked;
  }
  return { ok: true, props: out };
}

export const isUuid = (v: unknown): v is string =>
  typeof v === 'string' && UUID.test(v);
