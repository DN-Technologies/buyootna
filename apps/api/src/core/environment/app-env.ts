/**
 * Which environment this API serves: the production server or the
 * development server (docs/architecture/environments.md).
 *
 * Both run the same production-built image with NODE_ENV=production, so
 * NODE_ENV can't tell them apart (and keeps its security defaults on both).
 * APP_ENV can: set it to "development" in the dev server's apps/api/.env.
 * Anything else, or unset, is production, so a missing value never loosens
 * production.
 */
export type AppEnv = 'development' | 'production';

export const appEnv = (): AppEnv =>
  process.env.APP_ENV?.trim().toLowerCase() === 'development'
    ? 'development'
    : 'production';

export const isDevelopmentEnv = () => appEnv() === 'development';

// MESSAGING_ALLOWLIST: comma-separated phones (E.164, e.g. +96599887766)
// and emails. On the development server SMS and email go out only to
// these; everyone else's texts and emails are only logged (and SMS codes
// shown on the testing portal), so dev data never reaches a real person.
const allowlist = (): string[] =>
  (process.env.MESSAGING_ALLOWLIST ?? '')
    .split(',')
    .map((entry) =>
      entry
        .trim()
        .toLowerCase()
        .replace(/[\s\-()]/g, ''),
    )
    .filter(Boolean);

/**
 * Whether a real SMS/email may go to this recipient. Always true in
 * production; on the development server only for the allowlist.
 */
export const mayMessage = (recipient: string): boolean => {
  if (!isDevelopmentEnv()) return true;
  const normalized = recipient
    .trim()
    .toLowerCase()
    .replace(/[\s\-()]/g, '');
  return allowlist().includes(normalized);
};
