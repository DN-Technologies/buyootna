/**
 * The website's address for a thing in the app: what a share sends. Someone
 * with the app lands in it (+native-intent.tsx, on builds whose link domains
 * include this one: app.config.ts), anyone else on the web page. Buyootna
 * Beta shares the dev site, which has the dev server's data.
 */
const SITE_URL =
  process.env.EXPO_PUBLIC_APP_ENV === 'beta'
    ? 'https://dev.buyootna.com'
    : 'https://buyootna.com';

export type ProviderType = 'COMPANY' | 'OFFICE';

/** A company's or office's page, by its profile (identity) id. */
export const providerLink = (type: ProviderType, id: string) =>
  `${SITE_URL}/${type === 'COMPANY' ? 'companies' : 'offices'}/${id}`;

/** An ad's page. */
export const propertyLink = (id: string) => `${SITE_URL}/properties/${id}`;
