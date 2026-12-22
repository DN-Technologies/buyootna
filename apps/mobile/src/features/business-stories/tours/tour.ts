import type { TrimRange } from '@/features/stories/videoEditor';

/**
 * Business Stories B4 «جولة فيديو»: room chapters on a story video. The
 * server checks the same limits (tour.rules.ts) and drops the ones past
 * the video's end.
 */
export interface TourChapter {
  atMs: number;
  label: string;
}

export const TOUR_MAX_CHAPTERS = 12;
export const TOUR_MAX_LABEL = 20;
export const TOUR_MIN_GAP_MS = 1000;

/** «0:05», «1:00» (stories are 60 s at most). */
export function formatAt(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Sorted by time. */
export const sortChapters = (chapters: TourChapter[]) =>
  [...chapters].sort((a, b) => a.atMs - b.atMs);

/** Whether one more stop fits at `atMs` (not too many, not too close). */
export function canAddAt(chapters: TourChapter[], atMs: number): 'ok' | 'tooMany' | 'tooClose' {
  if (chapters.length >= TOUR_MAX_CHAPTERS) return 'tooMany';
  if (chapters.some((c) => Math.abs(c.atMs - atMs) < TOUR_MIN_GAP_MS)) return 'tooClose';
  return 'ok';
}

/**
 * The chapters as sent: the composer keeps them on the picked video's own
 * clock, so a new trim moves them with it; here they become times in the
 * kept part, and the ones outside it go.
 */
export function keptChapters(chapters: TourChapter[], trim: TrimRange | null): TourChapter[] {
  const start = trim?.startMs ?? 0;
  const end = trim?.endMs ?? Number.POSITIVE_INFINITY;
  return sortChapters(chapters)
    .filter((c) => c.atMs >= start && c.atMs < end)
    .map((c) => ({ atMs: Math.round(c.atMs - start), label: c.label.trim() }))
    .filter((c) => c.label.length > 0);
}

/** The stop being watched: the last one started, or none before the first. */
export function currentChapter(chapters: TourChapter[], ms: number): number {
  let at = -1;
  chapters.forEach((c, i) => {
    if (c.atMs <= ms) at = i;
  });
  return at;
}
