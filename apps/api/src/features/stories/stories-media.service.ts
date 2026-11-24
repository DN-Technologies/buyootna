import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

import {
  type PresignedPut,
  StorageService,
} from '../../core/storage/storage.service';
import {
  STORY_IMAGE_TYPES,
  STORY_MEDIA_URL_MAX_SECONDS,
  STORY_POSTER_TYPE,
  STORY_PREFIX,
  STORY_PROBE_BYTES,
  STORY_PUT_TTL_SECONDS,
  STORY_VIDEO_TYPES,
  type StoryImageType,
  type StoryMediaContentType,
} from './stories.constants';
import { dimensionProblem, probeImage } from './utils/image-probe';
import {
  probeVideoFile,
  VideoProbeUnavailableError,
  type VideoRules,
  type VideoVerdict,
} from './utils/video-probe';

// The upload's metadata key that ties the file to its story
const STORY_ID_META = 'story-id';

/** What the stored file turned out to be. */
export type MediaCheck =
  | { ok: true; width: number; height: number; durationMs?: number }
  // Not uploaded (yet): the story stays pending so the app can retry
  | { ok: false; missing: true }
  // Uploaded but not acceptable: the story fails
  | { ok: false; missing: false; reason: string };

/** Where a story's files are; none/null: the default bucket (Stockholm). */
export interface StoryLocation {
  mediaBucket?: string | null;
  mediaRegion?: string | null;
}

export interface StoryMediaRef extends StoryLocation {
  id: string;
  mediaKey: string;
  posterKey: string | null;
  expiresAt: Date;
}

export interface StoryLinks {
  mediaUrl: string;
  posterUrl: string | null;
  urlExpiresAt: Date;
}

/** Story files in S3: where they go, how they're uploaded, checked and served. */
@Injectable()
export class StoriesMediaService {
  // ffprobe on a local file; replaced in tests
  probeVideo: (path: string, rules?: VideoRules) => Promise<VideoVerdict> =
    probeVideoFile;

  constructor(private readonly storage: StorageService) {}

  /** The storage holding this story's files (its bucket, else the default). */
  storageFor(location?: StoryLocation | null): StorageService {
    return this.storage.forBucket(location?.mediaBucket, location?.mediaRegion);
  }

  /**
   * Where new stories go: the stories bucket when configured (Bahrain,
   * STORIES_S3_BUCKET + STORIES_S3_REGION), else null (the default bucket).
   */
  uploadTarget(): { mediaBucket: string; mediaRegion: string } | null {
    const bucket = process.env.STORIES_S3_BUCKET?.trim();
    const region = process.env.STORIES_S3_REGION?.trim();
    return bucket && region
      ? { mediaBucket: bucket, mediaRegion: region }
      : null;
  }

  /** stories/{identityId}/{storyId}/media.{ext}: chosen by the server only. */
  mediaKeyFor(
    identityId: string,
    storyId: string,
    contentType: StoryMediaContentType,
  ): string {
    const ext =
      contentType in STORY_IMAGE_TYPES
        ? STORY_IMAGE_TYPES[contentType as StoryImageType]
        : STORY_VIDEO_TYPES[contentType as keyof typeof STORY_VIDEO_TYPES];
    return `${STORY_PREFIX}${identityId}/${storyId}/media.${ext}`;
  }

  /** stories/{identityId}/{storyId}/poster.jpg: a video story's still. */
  posterKeyFor(identityId: string, storyId: string): string {
    return `${STORY_PREFIX}${identityId}/${storyId}/poster.jpg`;
  }

  /** The story id a key belongs to, or null for anything not ours. */
  storyIdFromKey(key: string): string | null {
    const match =
      /^stories\/[0-9a-f-]{36}\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/[a-z]+\.[a-z0-9]+$/i.exec(
        key,
      );
    return match ? match[1] : null;
  }

  presignUpload(
    storyId: string,
    key: string,
    contentType: string,
    sizeBytes: number,
    location?: StoryLocation | null,
  ): Promise<PresignedPut> {
    return this.storageFor(location).presignPut(
      key,
      {
        contentType,
        contentLength: sizeBytes,
        metadata: { [STORY_ID_META]: storyId },
      },
      STORY_PUT_TTL_SECONDS,
    );
  }

  /**
   * Checks the uploaded photo against what was recorded for its slot: it
   * exists, has the exact size and type, carries this story's id, and its
   * own bytes say it is that kind of image, within the size limits.
   */
  async checkImage(
    story: StoryLocation & {
      id: string;
      mediaKey: string;
      mediaContentType: string;
      mediaSizeBytes: number;
    },
  ): Promise<MediaCheck> {
    const head = await this.storageFor(story).headObject(story.mediaKey);
    if (!head) return { ok: false, missing: true };
    if (head.contentLength !== story.mediaSizeBytes) {
      return { ok: false, missing: false, reason: 'size_mismatch' };
    }
    if (head.contentType !== story.mediaContentType) {
      return { ok: false, missing: false, reason: 'type_mismatch' };
    }
    if (head.metadata[STORY_ID_META] !== story.id) {
      return { ok: false, missing: false, reason: 'metadata_mismatch' };
    }

    const start = await this.storageFor(story).getRange(
      story.mediaKey,
      0,
      Math.min(STORY_PROBE_BYTES, head.contentLength) - 1,
    );
    const image = probeImage(start);
    if (!image) return { ok: false, missing: false, reason: 'not_an_image' };
    if (image.type !== story.mediaContentType) {
      return { ok: false, missing: false, reason: 'content_mismatch' };
    }
    const sizeProblem = dimensionProblem(image.width, image.height);
    if (sizeProblem) return { ok: false, missing: false, reason: sizeProblem };
    return { ok: true, width: image.width, height: image.height };
  }

  /**
   * Checks an uploaded video and its poster. Both must match their slot
   * (size, type, this story's id); the poster must really be a JPEG within
   * the photo limits; the video is downloaded to a private temp folder and
   * judged by ffprobe (container, codecs, streams, ≤ 30.5 s, ≤ 1920 px),
   * then the copy is removed. Reels reuse this with their own `rules`.
   */
  async checkVideo(
    story: StoryLocation & {
      id: string;
      mediaKey: string;
      mediaContentType: string;
      mediaSizeBytes: number;
      posterKey: string | null;
      posterSizeBytes: number | null;
    },
    rules?: VideoRules,
  ): Promise<MediaCheck> {
    if (!story.posterKey || !story.posterSizeBytes) {
      return { ok: false, missing: false, reason: 'poster_missing' };
    }
    const [head, posterHead] = await Promise.all([
      this.storageFor(story).headObject(story.mediaKey),
      this.storageFor(story).headObject(story.posterKey),
    ]);
    if (!head || !posterHead) return { ok: false, missing: true };
    const mismatch =
      this.headMismatch(
        head,
        story.id,
        story.mediaSizeBytes,
        story.mediaContentType,
      ) ??
      this.headMismatch(
        posterHead,
        story.id,
        story.posterSizeBytes,
        STORY_POSTER_TYPE,
        'poster_',
      );
    if (mismatch) return { ok: false, missing: false, reason: mismatch };

    const posterStart = await this.storageFor(story).getRange(
      story.posterKey,
      0,
      Math.min(STORY_PROBE_BYTES, posterHead.contentLength) - 1,
    );
    const poster = probeImage(posterStart);
    if (!poster || poster.type !== STORY_POSTER_TYPE) {
      return { ok: false, missing: false, reason: 'poster_not_jpeg' };
    }
    if (dimensionProblem(poster.width, poster.height)) {
      return { ok: false, missing: false, reason: 'poster_too_large' };
    }

    const dir = await mkdtemp(join(tmpdir(), 'story-'));
    try {
      const file = join(dir, 'media');
      await this.storageFor(story).downloadToFile(
        story.mediaKey,
        file,
        story.mediaSizeBytes,
      );
      const verdict = await (rules
        ? this.probeVideo(file, rules)
        : this.probeVideo(file));
      if (!verdict.ok)
        return { ok: false, missing: false, reason: verdict.reason };
      return {
        ok: true,
        width: verdict.width,
        height: verdict.height,
        durationMs: verdict.durationMs,
      };
    } catch (error) {
      if (error instanceof VideoProbeUnavailableError) {
        // A server problem, not the file's: the story stays pending
        throw new ServiceUnavailableException({
          statusCode: 503,
          message: 'تعذر فحص الفيديو حالياً، حاول مرة أخرى',
          code: 'STORY_PROBE_UNAVAILABLE',
        });
      }
      throw error;
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  private headMismatch(
    head: {
      contentLength: number;
      contentType: string | null;
      metadata: Record<string, string>;
    },
    storyId: string,
    sizeBytes: number,
    contentType: string,
    prefix = '',
  ): string | null {
    if (head.contentLength !== sizeBytes) return `${prefix}size_mismatch`;
    if (head.contentType !== contentType) return `${prefix}type_mismatch`;
    if (head.metadata[STORY_ID_META] !== storyId)
      return `${prefix}metadata_mismatch`;
    return null;
  }

  /**
   * Signed links that stop working at the earlier of 15 minutes and the
   * story's expiry, and tell caches to keep the file no longer. A story
   * shown after its 24 hours (its author's archive, a highlight) gets the
   * full 15 minutes.
   */
  async linksFor(
    story: StoryMediaRef,
    now = new Date(),
    { afterExpiry = false }: { afterExpiry?: boolean } = {},
  ): Promise<StoryLinks> {
    // CloudFront (when configured): one link for the story's whole life,
    // signed until it expires, so the phone and the edge can cache it. A
    // story past its 24 hours (archive, highlight) gets an hourly link
    const live = !afterExpiry && story.expiresAt.getTime() > now.getTime();
    const hour = 3600;
    const cdnExpiry = live
      ? Math.floor(story.expiresAt.getTime() / 1000)
      : (Math.floor(now.getTime() / 1000 / hour) + 2) * hour;
    const cdnMedia = this.storageFor(story).cdnSignedUrl(
      story.mediaKey,
      cdnExpiry,
    );
    if (cdnMedia) {
      return {
        mediaUrl: cdnMedia,
        posterUrl: story.posterKey
          ? this.storageFor(story).cdnSignedUrl(story.posterKey, cdnExpiry)
          : null,
        urlExpiresAt: new Date(cdnExpiry * 1000),
      };
    }

    const untilExpiry = Math.floor(
      (story.expiresAt.getTime() - now.getTime()) / 1000,
    );
    const ttl = afterExpiry
      ? STORY_MEDIA_URL_MAX_SECONDS
      : Math.max(1, Math.min(STORY_MEDIA_URL_MAX_SECONDS, untilExpiry));
    const [mediaUrl, posterUrl] = await Promise.all([
      this.storageFor(story).signedMediaUrl(story.mediaKey, ttl),
      story.posterKey
        ? this.storageFor(story).signedMediaUrl(story.posterKey, ttl)
        : Promise.resolve(null),
    ]);
    return {
      mediaUrl,
      posterUrl,
      urlExpiresAt: new Date(now.getTime() + ttl * 1000),
    };
  }

  /** Every file a story has. */
  keysOf(story: { mediaKey: string; posterKey: string | null }): string[] {
    return story.posterKey
      ? [story.mediaKey, story.posterKey]
      : [story.mediaKey];
  }
}
