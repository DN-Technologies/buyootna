import { requireOptionalNativeModule } from 'expo';

import type {
  StoryVideoEditorNative,
  TrimmedVideo,
  TrimVideoOptions,
} from '../../../modules/story-video-editor';
import {
  STORY_AUDIO_BITRATE,
  STORY_VIDEO_BITRATE,
  STORY_VIDEO_MAX_BYTES,
  STORY_VIDEO_MAX_MS,
} from './storyPhoto';

// Compressed when heavier than this on average (the target is 2.5 Mbps):
// a lighter file is already small, and a second encode only loses quality
export const STORY_REENCODE_ABOVE_BPS = 3_500_000;

export type { TrimmedVideo, TrimVideoOptions };

// A longer source can be picked when it's cut down here; past this, it's
// likely a mistake (and slow to export)
export const STORY_SOURCE_VIDEO_MAX_MS = 10 * 60_000;
// The shortest part that can be kept
export const STORY_TRIM_MIN_MS = 1_000;

/**
 * The native trimmer (modules/story-video-editor), or null on app builds
 * made before it existed: an over-the-air update on those keeps the old
 * rule (videos of 60 s at most, posted as they are).
 */
export function getVideoEditor(): StoryVideoEditorNative | null {
  return requireOptionalNativeModule<StoryVideoEditorNative>('StoryVideoEditor');
}

export interface TrimRange {
  startMs: number;
  endMs: number;
}

/** A video's first part that a story (or, with `maxMs`, a reel) can hold. */
export function initialTrim(
  durationMs: number | null,
  maxMs: number = STORY_VIDEO_MAX_MS,
): TrimRange {
  return {
    startMs: 0,
    endMs: Math.min(durationMs ?? maxMs, maxMs),
  };
}

/**
 * Whether the video has to go through the trimmer before upload: a part of
 * it, without sound, or too big to upload as it is.
 */
export function needsTrim(
  video: { durationMs: number | null; sizeBytes: number },
  range: TrimRange,
  muted: boolean,
): boolean {
  if (muted || range.startMs > 0) return true;
  if (video.sizeBytes > STORY_VIDEO_MAX_BYTES) return true;
  // The encoder's rounding: a few ms short of the end is the whole video
  return video.durationMs !== null && range.endMs < video.durationMs - 100;
}

/**
 * Whether the video goes through the encoder: to cut it (needsTrim) or, on
 * builds that can (`compress`), because it's heavier than the target.
 */
export function needsEncode(
  video: { durationMs: number | null; sizeBytes: number },
  range: TrimRange,
  muted: boolean,
  compress: boolean,
): boolean {
  if (needsTrim(video, range, muted)) return true;
  if (!compress) return false;
  // Length unknown: compressing is the safe side
  if (!video.durationMs) return true;
  return (video.sizeBytes * 8 * 1000) / video.durationMs > STORY_REENCODE_ABOVE_BPS;
}

/** «0:20» */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * About how big the story's video will be to upload (WhatsApp shows it by
 * the length): what encodeStoryVideo will make of it. Sent as it is when it
 * isn't re-encoded; compressed (1.8.0 on) to the target bitrate, never more
 * than its share of the source; only cut (older builds): its share of the
 * source. The poster (under 1 MB) is left out.
 */
export function estimateStoryVideoBytes(
  video: { durationMs: number | null; sizeBytes: number },
  range: TrimRange,
  muted: boolean,
  compress: boolean,
): number {
  if (!needsEncode(video, range, muted, compress)) return video.sizeBytes;
  const keptMs = Math.max(0, range.endMs - range.startMs);
  const share = video.durationMs
    ? (video.sizeBytes * keptMs) / video.durationMs
    : video.sizeBytes;
  if (!compress) return Math.round(share);
  const bps = STORY_VIDEO_BITRATE + (muted ? 0 : STORY_AUDIO_BITRATE);
  return Math.round(Math.min(share, (bps * keptMs) / 8 / 1000));
}

/** «4.8 MB», «12 MB», «0.1 MB» at the least. */
export function formatMegabytes(bytes: number): string {
  const mb = Math.max(0.1, bytes / (1024 * 1024));
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}
