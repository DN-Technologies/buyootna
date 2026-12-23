import { ForbiddenException, HttpException } from '@nestjs/common';

import { assertActiveCompanySubscription } from '../../company-subscriptions/company-subscription.rules';
import { assertApprovedProvider } from '../../identities/persona-rules';
import type { StoriesService } from '../stories.service';
import { AUTHOR, NOW, setupStoriesService } from './stories-service.harness';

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

/** Upload slots (photo and video): keys, presigned PUTs, limits, who may post. */
describe('StoriesService: upload slots', () => {
  const harness = setupStoriesService();
  const { prisma, media } = harness;
  let service: StoriesService;
  beforeEach(() => {
    service = harness.service;
  });

  describe('createUpload', () => {
    const dto = {
      mediaType: 'IMAGE' as const,
      contentType: 'image/jpeg' as const,
      sizeBytes: 2048,
    };

    // Step 2: new stories go to the stories bucket in Bahrain when it is set
    it('with the stories bucket set: the story records it and uploads go there', async () => {
      const target = { mediaBucket: 'stories-bh', mediaRegion: 'me-south-1' };
      media.uploadTarget.mockReturnValueOnce(target);
      const slot = await service.createUpload(AUTHOR, dto, NOW);
      expect(prisma.story.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          id: slot.storyId,
          ...target,
        }) as Record<string, unknown>,
      });
      expect(media.presignUpload).toHaveBeenCalledWith(
        slot.storyId,
        `stories/${AUTHOR}/${slot.storyId}/media.jpg`,
        'image/jpeg',
        2048,
        target,
      );
    });

    it('issues a pending story with a server-chosen key and a presigned PUT', async () => {
      const slot = await service.createUpload(AUTHOR, dto, NOW);

      expect(prisma.story.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          id: slot.storyId,
          identityId: AUTHOR,
          status: 'PENDING',
          mediaKey: `stories/${AUTHOR}/${slot.storyId}/media.jpg`,
          mediaContentType: 'image/jpeg',
          mediaSizeBytes: 2048,
          expiresAt: new Date(NOW.getTime() + 30 * 60 * 1000),
        }) as Record<string, unknown>,
      });
      expect(media.presignUpload).toHaveBeenCalledWith(
        slot.storyId,
        `stories/${AUTHOR}/${slot.storyId}/media.jpg`,
        'image/jpeg',
        2048,
        // no stories bucket set: the default one
        null,
      );
      expect(slot.media).toEqual({
        method: 'PUT',
        url: 'https://s3.example/put',
        headers: { 'Content-Type': 'image/jpeg', 'Content-Length': '2048' },
      });
      expect(slot.uploadUrlExpiresAt).toBe('2026-10-20T12:10:00.000Z');
    });

    it("replaces the profile's older pending slot under the profile's lock", async () => {
      await service.createUpload(AUTHOR, dto, NOW);
      expect(prisma.story.updateMany).toHaveBeenCalledWith({
        // The owner's own pending upload (F1: a member's are their own)
        where: {
          identityId: AUTHOR,
          status: 'PENDING',
          createdByUserId: null,
          // F2: never an editor's draft in review
          reviewState: null,
        },
        data: { status: 'FAILED', failureReason: 'replaced', expiresAt: NOW },
      });
      // lockKeys: SELECT pg_advisory_xact_lock(hashtext('story:<id>'))
      expect(prisma.$executeRaw).toHaveBeenCalledWith(
        expect.anything(),
        `story:${AUTHOR}`,
      );
      const lock = prisma.$executeRaw.mock.invocationCallOrder[0];
      const replace = prisma.story.updateMany.mock.invocationCallOrder[0];
      const create = prisma.story.create.mock.invocationCallOrder[0];
      expect(lock).toBeLessThan(replace);
      expect(replace).toBeLessThan(create);
    });

    it('the limits are counted again under the lock', async () => {
      // Early check passes; another request filled the limit meanwhile
      prisma.story.count
        .mockResolvedValueOnce(19)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(20)
        .mockResolvedValueOnce(0);
      const error: unknown = await service
        .createUpload(AUTHOR, dto, NOW)
        .catch((e: unknown) => e);
      expect((error as HttpException).getStatus()).toBe(429);
      const lock = prisma.$executeRaw.mock.invocationCallOrder[0];
      const recount = prisma.story.count.mock.invocationCallOrder[2];
      expect(lock).toBeLessThan(recount);
      expect(prisma.story.create).not.toHaveBeenCalled();
    });

    it('individuals cannot post', async () => {
      prisma.identity.findUnique.mockResolvedValue({ type: 'INDIVIDUAL' });
      await expect(service.createUpload(AUTHOR, dto, NOW)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.story.create).not.toHaveBeenCalled();
    });

    it('offices can post (approval checked, subscription rule passes them)', async () => {
      prisma.identity.findUnique.mockResolvedValue({ type: 'OFFICE' });
      await service.createUpload(AUTHOR, dto, NOW);
      expect(assertApprovedProvider).toHaveBeenCalledWith(prisma, AUTHOR);
      expect(assertActiveCompanySubscription).toHaveBeenCalledWith(
        prisma,
        AUTHOR,
      );
    });

    it('an unapproved provider is refused', async () => {
      (assertApprovedProvider as jest.Mock).mockRejectedValue(
        new ForbiddenException('حسابك قيد المراجعة'),
      );
      await expect(service.createUpload(AUTHOR, dto, NOW)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prisma.story.create).not.toHaveBeenCalled();
    });

    it('a company without a subscription gets SUBSCRIPTION_REQUIRED', async () => {
      (assertActiveCompanySubscription as jest.Mock).mockRejectedValue(
        new ForbiddenException({ code: 'SUBSCRIPTION_REQUIRED' }),
      );
      await expect(service.createUpload(AUTHOR, dto, NOW)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it.each([
      ['20 live stories', 20, 0],
      ['30 published in 24h', 0, 30],
    ])('refuses at %s', async (_label, live, today) => {
      prisma.story.count
        .mockResolvedValueOnce(live)
        .mockResolvedValueOnce(today);
      const error = await service
        .createUpload(AUTHOR, dto, NOW)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: 'STORY_LIMIT',
      });
    });
  });

  describe('createUpload (video)', () => {
    const video = {
      mediaType: 'VIDEO' as const,
      contentType: 'video/mp4' as const,
      sizeBytes: 20 * 1024 * 1024,
      poster: { contentType: 'image/jpeg' as const, sizeBytes: 90_000 },
    };

    it('issues a slot for the video and its poster, both signed to the story', async () => {
      const slot = await service.createUpload(AUTHOR, video, NOW);
      const mediaKey = `stories/${AUTHOR}/${slot.storyId}/media.mp4`;
      const posterKey = `stories/${AUTHOR}/${slot.storyId}/poster.jpg`;
      expect(prisma.story.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          mediaType: 'VIDEO',
          mediaKey,
          mediaContentType: 'video/mp4',
          mediaSizeBytes: 20 * 1024 * 1024,
          posterKey,
          posterSizeBytes: 90_000,
        }) as Record<string, unknown>,
      });
      expect(media.presignUpload).toHaveBeenCalledWith(
        slot.storyId,
        mediaKey,
        'video/mp4',
        20 * 1024 * 1024,
        // no stories bucket set: the default one
        null,
      );
      expect(media.presignUpload).toHaveBeenCalledWith(
        slot.storyId,
        posterKey,
        'image/jpeg',
        90_000,
        // no stories bucket set: the default one
        null,
      );
      expect(slot.poster).toMatchObject({ method: 'PUT' });
    });

    it('a photo slot has no poster', async () => {
      const slot = await service.createUpload(
        AUTHOR,
        { mediaType: 'IMAGE', contentType: 'image/jpeg', sizeBytes: 2048 },
        NOW,
      );
      expect(slot.poster).toBeUndefined();
      expect(prisma.story.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          posterKey: null,
          posterSizeBytes: null,
        }) as Record<string, unknown>,
      });
    });
  });
});
