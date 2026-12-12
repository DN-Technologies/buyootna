import {
  ConflictException,
  HttpException,
  UnprocessableEntityException,
} from '@nestjs/common';

import type { StoriesService } from '../stories.service';
import {
  AUTHOR,
  NOW,
  pending,
  setupStoriesService,
  STORY,
} from './stories-service.harness';
import { callArg } from './test-utils';

// The real lockKeys runs (against the mocked $executeRaw); only the
// approval check is stubbed
jest.mock('../../identities/persona-rules', () => ({
  ...jest.requireActual<Record<string, unknown>>(
    '../../identities/persona-rules',
  ),
  assertApprovedProvider: jest.fn(),
}));
jest.mock('../../company-subscriptions/company-subscription.rules', () => ({
  assertActiveCompanySubscription: jest.fn(),
}));

/** Publishing a video: checked as a video, its length stored, video wording. */
describe('StoriesService: publishing a video', () => {
  const harness = setupStoriesService();
  const { prisma, media, storage } = harness;
  let service: StoriesService;
  beforeEach(() => {
    service = harness.service;
  });

  describe('publish (video)', () => {
    const videoPending = () =>
      pending({
        mediaType: 'VIDEO',
        mediaKey: `stories/${AUTHOR}/${STORY}/media.mp4`,
        mediaContentType: 'video/mp4',
        posterKey: `stories/${AUTHOR}/${STORY}/poster.jpg`,
        posterSizeBytes: 90_000,
      });
    beforeEach(() => {
      prisma.story.findUnique.mockResolvedValue(videoPending());
      media.checkVideo.mockResolvedValue({
        ok: true,
        width: 720,
        height: 1280,
        durationMs: 29_800,
      });
    });

    it('is checked as a video, and its measured length is stored', async () => {
      await service.publish(STORY, AUTHOR, {}, NOW);
      expect(media.checkVideo).toHaveBeenCalled();
      expect(media.checkImage).not.toHaveBeenCalled();
      expect(
        callArg<{ data: Record<string, unknown> }>(prisma.story.updateMany)
          .data,
      ).toMatchObject({ width: 720, height: 1280, durationMs: 29_800 });
    });

    it('not fully uploaded is 409 with a video message', async () => {
      media.checkVideo.mockResolvedValue({ ok: false, missing: true });
      const error = await service
        .publish(STORY, AUTHOR, {}, NOW)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ConflictException);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: 'STORY_UPLOAD_INCOMPLETE',
        message: 'لم يكتمل رفع الفيديو بعد',
      });
    });

    it('too long: 422 saying so, the story fails and both files are deleted', async () => {
      media.checkVideo.mockResolvedValue({
        ok: false,
        missing: false,
        reason: 'too_long',
      });
      const error = await service
        .publish(STORY, AUTHOR, {}, NOW)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(UnprocessableEntityException);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: 'STORY_MEDIA_INVALID',
        reason: 'too_long',
        message: 'مدة الفيديو تتجاوز 60 ثانية',
      });
      expect(storage.deleteKeysReporting).toHaveBeenCalledWith([
        `stories/${AUTHOR}/${STORY}/media.mp4`,
        `stories/${AUTHOR}/${STORY}/poster.jpg`,
      ]);
    });

    it('a photo that is too large keeps the photo wording', async () => {
      prisma.story.findUnique.mockResolvedValue(
        pending({ status: 'FAILED', failureReason: 'too_large' }),
      );
      const error = await service
        .publish(STORY, AUTHOR, {}, NOW)
        .catch((e: unknown) => e);
      expect((error as HttpException).getResponse()).toMatchObject({
        message: 'الملف المرفوع غير صالح، يرجى اختيار صورة أخرى',
      });
    });
  });
});
