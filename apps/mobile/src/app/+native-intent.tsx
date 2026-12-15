/**
 * Links from outside the app: a shared link to one of the website's pages
 * opens the same thing in the app, as the page's «فتح في التطبيق» does.
 *   /reels/<id>                      → /reels?startId=<id>
 *   /companies/<id>                  → /company/<id>
 *   /offices/<id>                    → /office/<id>
 *   /properties/<id>, /property/<id> → /property/<id> (the second is how
 *                                      ads were shared until Dec 2026)
 * Anything else goes where it pointed.
 */
const SITE_LINK =
  /^(?:https?:\/\/(?:www\.|dev\.)?buyootna\.(?:com|cloud))?\/(reels|companies|offices|properties|property)\/([A-Za-z0-9-]+)\/?(?:[?#].*)?$/;

const SCREENS: Record<string, (id: string) => string> = {
  reels: (id) => `/reels?startId=${id}`,
  companies: (id) => `/company/${id}`,
  offices: (id) => `/office/${id}`,
  properties: (id) => `/property/${id}`,
  property: (id) => `/property/${id}`,
};

export function siteLinkPath(path: string): string | null {
  const [, page, id] = SITE_LINK.exec(path) ?? [];
  // /reels/new is the app's own composer, never a shared link
  if (!page || !id || id === 'new') return null;
  return SCREENS[page](id);
}

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return siteLinkPath(path) ?? path;
}
