import { BadRequestException } from '@nestjs/common';

/**
 * Business Stories B4 «جولة فيديو»: room chapters on a story video
 * («الصالة 0:05، المطبخ 0:20»). The viewer shows them as chips above the
 * progress bar; a tap seeks there.
 */
export const TOUR_LIMITS = {
  maxChapters: 12,
  maxLabel: 20,
  // Two chapters closer than this are one place
  minGapMs: 1000,
} as const;

export const TOUR_TEXT = {
  videoOnly: 'الجولة متاحة لقصص الفيديو فقط',
  tooMany: 'يمكن إضافة 12 محطة على الأكثر',
  label: 'اسم المحطة مطلوب، 20 حرفاً على الأكثر',
  time: 'وقت المحطة غير صالح',
  tooClose: 'بين كل محطتين ثانية على الأقل',
};

export interface TourChapter {
  atMs: number;
  label: string;
}

/**
 * The chapters as stored: trimmed, sorted by time, checked (400 otherwise).
 * Called before the file is read; `forVideoMs` drops the ones past the
 * video's end once its length is known.
 */
export function normalizeChapters(
  chapters: { atMs: number; label: string }[] | undefined,
  mediaType: 'IMAGE' | 'VIDEO',
): TourChapter[] | null {
  if (!chapters || chapters.length === 0) return null;
  if (mediaType !== 'VIDEO') throw new BadRequestException(TOUR_TEXT.videoOnly);
  if (chapters.length > TOUR_LIMITS.maxChapters) {
    throw new BadRequestException(TOUR_TEXT.tooMany);
  }
  const out = chapters.map((c) => {
    const label = typeof c.label === 'string' ? c.label.trim() : '';
    if (!label || [...label].length > TOUR_LIMITS.maxLabel) {
      throw new BadRequestException(TOUR_TEXT.label);
    }
    if (!Number.isInteger(c.atMs) || c.atMs < 0) {
      throw new BadRequestException(TOUR_TEXT.time);
    }
    return { atMs: c.atMs, label };
  });
  out.sort((a, b) => a.atMs - b.atMs);
  for (let i = 1; i < out.length; i++) {
    if (out[i].atMs - out[i - 1].atMs < TOUR_LIMITS.minGapMs) {
      throw new BadRequestException(TOUR_TEXT.tooClose);
    }
  }
  return out;
}

/**
 * Only the chapters inside the video (spec point 12: past its end they are
 * dropped); none left, no tour. Without a known length, all of them.
 */
export function forVideoMs(
  chapters: TourChapter[] | null,
  durationMs: number | null | undefined,
): TourChapter[] | null {
  if (!chapters) return null;
  const inside =
    typeof durationMs === 'number' && durationMs > 0
      ? chapters.filter((c) => c.atMs < durationMs)
      : chapters;
  return inside.length > 0 ? inside : null;
}

/** A stored value read back (a JSON column): only well-formed chapters. */
export function chaptersOf(value: unknown): TourChapter[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (c): c is TourChapter =>
      !!c &&
      typeof c === 'object' &&
      typeof (c as TourChapter).atMs === 'number' &&
      typeof (c as TourChapter).label === 'string',
  );
}
