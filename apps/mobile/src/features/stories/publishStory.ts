import {
  audienceBody,
  type StoryAudienceChoice,
} from '@/features/business-stories/audience/audience';
import type { storiesService as StoriesService } from '@/shared/api/stories.service';
import type { StoryPollInput } from '@/shared/api/storyPolls.service';
import type {
  ScheduledStory,
  storyScheduleService as StoryScheduleService,
} from '@/shared/api/storySchedule.service';
import type { StoryOverlay } from '@/shared/api/templates.service';
import { t } from '@/shared/i18n';

import type {
  AuthorStory,
  StoryPhotoType,
  StoryUploadRequest,
  StoryUploadSlot,
  StoryVideoType,
} from './types';
import { uploadThenPublish } from './uploadThenPublish';

/** A picked photo, or a video with the poster made from it. */
export type StoryMedia =
  | {
      kind: 'IMAGE';
      uri: string;
      type: StoryPhotoType;
      sizeBytes: number;
      // Its pixels, when known: a large photo is made screen-sized first
      size?: { width: number; height: number };
    }
  | {
      kind: 'VIDEO';
      uri: string;
      type: StoryVideoType;
      sizeBytes: number;
      durationMs: number | null;
      poster: { uri: string; sizeBytes: number };
    };

type Service = Pick<
  typeof StoriesService,
  'createUpload' | 'uploadToSlot' | 'publish'
> &
  Partial<Pick<typeof StoriesService, 'remove'>> &
  // Business Stories F3: only needed to schedule
  Partial<Pick<typeof StoryScheduleService, 'schedule'>>;

/** The author cancelled while it uploaded: nothing is posted. */
export class StoryCancelledError extends Error {
  constructor() {
    super('cancelled');
  }
}

/** The upload to S3 failed even after retrying. */
export class StoryUploadError extends Error {
  constructor(
    readonly status: number,
    readonly kind: 'IMAGE' | 'VIDEO' = 'IMAGE',
  ) {
    super(`upload failed (${status})`);
  }
}

const errorCode = (error: unknown) =>
  (error as { response?: { data?: { code?: string } } })?.response?.data?.code;

const uploadRequest = (media: StoryMedia): StoryUploadRequest =>
  media.kind === 'VIDEO'
    ? {
        mediaType: 'VIDEO',
        contentType: media.type,
        sizeBytes: media.sizeBytes,
        poster: { contentType: 'image/jpeg', sizeBytes: media.poster.sizeBytes },
      }
    : { mediaType: 'IMAGE', contentType: media.type, sizeBytes: media.sizeBytes };

/**
 * Posts a story, through uploadThenPublish: the files straight to S3 (a
 * video's poster first), then publish, with the same retries. Aborting
 * `signal` stops the upload on the spot and deletes what reached the server
 * (even a story whose publish was already on its way).
 */
export async function publishStory(
  service: Service,
  media: StoryMedia,
  details: {
    caption?: string;
    propertyId?: string;
    audience?: StoryAudienceChoice;
    // Business Stories B2 «استطلاع»
    poll?: StoryPollInput;
    // Business Stories C3 «الأسئلة»
    questionsEnabled?: boolean;
    // Business Stories B5 «تخفيض السعر»
    priceDrop?: boolean;
    // Business Stories B7 «وصول مبكر» (private only)
    earlyAccessHours?: number;
    // Business Stories B8 «فرصة استثمارية»: the expected rent (a sale ad)
    investment?: { rent: number; period: 'MONTHLY' | 'YEARLY' };
    // Business Stories F3 «جدولة»: uploaded now, published then (ISO)
    publishAt?: string;
    // Business Stories E1 «ضمن حملة»
    campaignId?: string;
    // Business Stories F4 «قالب»
    overlay?: StoryOverlay;
  },
  onProgress?: (fraction: number) => void,
  now: () => number = Date.now,
  signal?: AbortSignal,
): Promise<AuthorStory | ScheduledStory> {
  const body = {
    ...(details.caption?.trim() ? { caption: details.caption.trim() } : {}),
    ...(details.propertyId ? { propertyId: details.propertyId } : {}),
    // Business Stories A1: only for a private story (none = everyone)
    ...audienceBody(details.audience),
    ...(details.poll ? { poll: details.poll } : {}),
    ...(details.questionsEnabled ? { questionsEnabled: true } : {}),
    ...(details.priceDrop ? { priceDrop: true } : {}),
    ...(details.earlyAccessHours ? { earlyAccessHours: details.earlyAccessHours } : {}),
    ...(details.investment ? { investment: details.investment } : {}),
    ...(details.campaignId ? { campaignId: details.campaignId } : {}),
    ...(details.overlay ? { overlay: details.overlay } : {}),
  };
  const request = uploadRequest(media);
  const storyIds: string[] = [];
  const { publishAt } = details;
  const schedule = service.schedule;
  const posting = uploadThenPublish<StoryUploadSlot, AuthorStory | ScheduledStory>({
    createSlot: async () => {
      const slot = await service.createUpload(request);
      storyIds.push(slot.storyId);
      return slot;
    },
    put: signal
      ? (target, uri, report) => service.uploadToSlot(target, uri, report, signal)
      : service.uploadToSlot,
    mediaUri: media.uri,
    posterUri: media.kind === 'VIDEO' ? media.poster.uri : undefined,
    // Scheduled: the same checks now, live at publishAt (same retries)
    publish: (slot) =>
      publishAt && schedule
        ? schedule(slot.storyId, { ...body, publishAt })
        : service.publish(slot.storyId, body),
    incompleteCode: 'STORY_UPLOAD_INCOMPLETE',
    uploadError: (status) => new StoryUploadError(status, media.kind),
    onProgress,
    now,
    signal,
  });
  if (!signal) return posting;

  const outcome = await posting.then(
    (story) => ({ story }),
    (error: unknown) => ({ error }),
  );
  if (signal.aborted) {
    await Promise.all(
      storyIds.map((id) => service.remove?.(id).catch(() => undefined)),
    );
    throw new StoryCancelledError();
  }
  if ('error' in outcome) throw outcome.error;
  return outcome.story;
}

const serverMessage = (error: unknown) => {
  const response = (
    error as { response?: { status?: number; data?: { message?: unknown } } }
  )?.response;
  // A server fault says nothing useful to the author (QA: «Internal server
  // error» in English): the generic Arabic message instead
  if ((response?.status ?? 0) >= 500) return null;
  const message = response?.data?.message;
  return typeof message === 'string' ? message : null;
};

/** What to tell the author when posting failed. */
/** The video couldn't be made ready (cut, compressed): says why, in Arabic. */
export class StoryPrepareError extends Error {}

export function storyPublishErrorMessage(error: unknown): string {
  if (error instanceof StoryPrepareError) return error.message;
  if (error instanceof StoryUploadError) {
    return error.kind === 'VIDEO'
      ? t('stories.publish.videoUpload')
      : t('stories.publish.imageUpload');
  }
  switch (errorCode(error)) {
    case 'STORY_LIMIT':
      return t('stories.publish.limit');
    case 'STORY_PUBLISHER_ONLY':
      return t('stories.publisherOnly');
    case 'STORY_MEDIA_INVALID':
      // The server says why (e.g. a video over 60 s)
      return serverMessage(error) ?? t('stories.publish.invalidImage');
    case 'STORY_UPLOAD_EXPIRED':
      return t('stories.publish.expired');
    case 'STORY_PROPERTY_INVALID':
      return t('stories.publish.propertyInvalid');
    case 'STORY_SCHEDULE_LIMIT':
      return t('stories.publish.scheduleLimit');
    default:
      return serverMessage(error) ?? t('stories.publish.failed');
  }
}
