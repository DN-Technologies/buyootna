import type { IncomingHttpHeaders } from 'http';

export type AppLanguage = 'ar' | 'en';

/**
 * The language to answer in: only from `X-App-Language`, which the app sets
 * from its own setting. Never `Accept-Language`, which phones fill in with
 * the system language (an Arabic app on an English phone would get English).
 * Arabic without it: older apps, the admin portal, curl.
 */
export function requestLanguage(
  headers: IncomingHttpHeaders | undefined,
): AppLanguage {
  const value = headers?.['x-app-language'];
  const first = Array.isArray(value) ? value[0] : value;
  return first?.trim().toLowerCase() === 'en' ? 'en' : 'ar';
}
