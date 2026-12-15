import type { FeedAuthor } from './types';

/**
 * «القصص»'s icon on the individual home (Figma 11618:24844):
 * - `none`: nothing left to watch, the plain dashed circle;
 * - `animate`: a story published since «القصص» was last opened, the green
 *   ring draws on, the circle bounces and the dot pops (3 loops, then rests);
 * - `static`: unwatched stories, but nothing newer than the last visit, the
 *   finished frame (ring + dot) without motion.
 */
export type StoriesIndicator = 'none' | 'static' | 'animate';

type Author = Pick<FeedAuthor, 'hasUnseen' | 'latestPublishedAt'>;

const time = (iso: string | null | undefined) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? null : t;
};

/** `lastOpenedAt`: the newest story shown when «القصص» was last opened. */
export function storiesIndicatorState(
  authors: Author[],
  lastOpenedAt: string | null,
): StoriesIndicator {
  const unseen = authors.filter((a) => a.hasUnseen);
  if (unseen.length === 0) return 'none';
  const opened = time(lastOpenedAt);
  if (opened == null) return 'animate';
  return unseen.some((a) => (time(a.latestPublishedAt) ?? 0) > opened)
    ? 'animate'
    : 'static';
}

/**
 * The newest story in the list, saved as «opened up to here». The server's
 * time, not the phone's, so a phone clock that runs ahead can't hide one.
 */
export function newestPublishedAt(authors: Author[]): string | null {
  let best: string | null = null;
  let bestTime = -Infinity;
  for (const a of authors) {
    const t = time(a.latestPublishedAt);
    if (t != null && t > bestTime) {
      bestTime = t;
      best = a.latestPublishedAt;
    }
  }
  return best;
}
