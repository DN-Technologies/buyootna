// The app's old stand-in for "no photo" (via.placeholder.com): never a
// photo, and the site no longer serves it (a grey circle where the name's
// initial belongs). Older accounts still have it saved.
export const PLACEHOLDER_AVATAR = /^https?:\/\/via\.placeholder\.com\//i;

/** The photo, or undefined when there's none (empty, or the old stand-in). */
export const realPhoto = (url?: string | null): string | undefined =>
  url && !PLACEHOLDER_AVATAR.test(url) ? url : undefined;
