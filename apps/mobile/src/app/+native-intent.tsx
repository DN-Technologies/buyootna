/**
 * Links from outside the app. A shared reel link
 * (https://buyootna.cloud/reels/<id>, the web page of that reel) opens the
 * reel in the app — the same screen the site's «فتح في التطبيق» opens
 * (/reels?startId=<id>). Anything else goes where it pointed.
 */
const REEL_LINK =
  /^(?:https?:\/\/(?:www\.)?buyootna\.cloud)?\/reels\/([A-Za-z0-9-]+)\/?(?:[?#].*)?$/;

export function reelLinkPath(path: string): string | null {
  const id = REEL_LINK.exec(path)?.[1];
  // /reels/new is the app's own composer, never a shared link
  if (!id || id === 'new') return null;
  return `/reels?startId=${id}`;
}

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return reelLinkPath(path) ?? path;
}
