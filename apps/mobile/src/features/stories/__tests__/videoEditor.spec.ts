import { clampTrim } from '../components/composer/VideoTrimBar';
import { formatClock, initialTrim, needsEncode, needsTrim } from '../videoEditor';

jest.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-video-thumbnails', () => ({ getThumbnailAsync: jest.fn() }));

describe('the video trim', () => {
  it('starts with what a story can hold', () => {
    expect(initialTrim(120_000)).toEqual({ startMs: 0, endMs: 60_000 });
    expect(initialTrim(12_000)).toEqual({ startMs: 0, endMs: 12_000 });
    expect(initialTrim(null)).toEqual({ startMs: 0, endMs: 60_000 });
  });

  it('keeps the part 1–60 s long and inside the video', () => {
    // The end can't pass 60 s after the start, nor the video's end
    expect(clampTrim({ startMs: 10_000, endMs: 90_000 }, 120_000, 'end')).toEqual({
      startMs: 10_000,
      endMs: 70_000,
    });
    expect(clampTrim({ startMs: 0, endMs: 200_000 }, 20_000, 'end').endMs).toBe(20_000);
    // The start stays a second before the end, and within 60 s of it
    expect(clampTrim({ startMs: 39_500, endMs: 40_000 }, 120_000, 'start').startMs).toBe(39_000);
    expect(clampTrim({ startMs: 0, endMs: 70_000 }, 120_000, 'start').startMs).toBe(10_000);
    expect(clampTrim({ startMs: -500, endMs: 5_000 }, 120_000, 'start').startMs).toBe(0);
  });

  it('cuts only when a part, no sound, or too big a file is asked for', () => {
    const video = { durationMs: 20_000, sizeBytes: 8 * 1024 * 1024 };
    expect(needsTrim(video, { startMs: 0, endMs: 20_000 }, false)).toBe(false);
    // The encoder's rounding: a few ms short is still the whole video
    expect(needsTrim(video, { startMs: 0, endMs: 19_950 }, false)).toBe(false);
    expect(needsTrim(video, { startMs: 0, endMs: 15_000 }, false)).toBe(true);
    expect(needsTrim(video, { startMs: 2_000, endMs: 20_000 }, false)).toBe(true);
    expect(needsTrim(video, { startMs: 0, endMs: 20_000 }, true)).toBe(true);
    expect(
      needsTrim({ ...video, sizeBytes: 60 * 1024 * 1024 }, { startMs: 0, endMs: 20_000 }, false),
    ).toBe(true);
  });

  // App 1.8.0: compressed to 2.5 Mbps when heavier than 3.5 Mbps
  it('compresses a heavy video only where the app build can', () => {
    const whole = { startMs: 0, endMs: 20_000 };
    // 8 MB in 20 s is about 3.4 Mbps; 20 MB, about 8.4
    const light = { durationMs: 20_000, sizeBytes: 8 * 1024 * 1024 };
    const heavy = { durationMs: 20_000, sizeBytes: 20 * 1024 * 1024 };
    expect(needsEncode(light, whole, false, true)).toBe(false);
    expect(needsEncode(heavy, whole, false, true)).toBe(true);
    // Builds without compression (1.7.0): only a cut, as before
    expect(needsEncode(heavy, whole, false, false)).toBe(false);
    expect(needsEncode(light, whole, true, false)).toBe(true);
    // Length unknown: compressed, to be safe
    expect(needsEncode({ ...light, durationMs: null }, { startMs: 0, endMs: 60_000 }, false, true)).toBe(true);
  });

  it('shows times as m:ss', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(20_000)).toBe('0:20');
    expect(formatClock(95_400)).toBe('1:35');
  });
});

describe('a longer limit (reels)', () => {
  it('starts with the first 60 seconds', () => {
    expect(initialTrim(120_000, 60_000)).toEqual({ startMs: 0, endMs: 60_000 });
    expect(initialTrim(null, 60_000)).toEqual({ startMs: 0, endMs: 60_000 });
    expect(initialTrim(12_000, 60_000)).toEqual({ startMs: 0, endMs: 12_000 });
  });

  it('lets the kept part grow to 60 seconds, and no further', () => {
    expect(
      clampTrim({ startMs: 0, endMs: 45_000 }, 120_000, 'end', 60_000).endMs,
    ).toBe(45_000);
    expect(
      clampTrim({ startMs: 0, endMs: 90_000 }, 120_000, 'end', 60_000).endMs,
    ).toBe(60_000);
    // Stories take a minute too now (owner)
    expect(clampTrim({ startMs: 0, endMs: 90_000 }, 120_000, 'end').endMs).toBe(
      60_000,
    );
  });
});
