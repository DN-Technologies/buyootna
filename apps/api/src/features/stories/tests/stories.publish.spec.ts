import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  HttpException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';

import { assertActiveCompanySubscription } from '../../company-subscriptions/company-subscription.rules';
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

/** Publishing a photo: the server check, gating again, races, expired slots. */
describe('StoriesService: publishing', () => {
  const harness = setupStoriesService();
  const { prisma, media, storage } = harness;
  let service: StoriesService;
  beforeEach(() => {
    service = harness.service;
  });

  describe('publish', () => {
    beforeEach(() => {
      prisma.story.findUnique.mockResolvedValue(pending());
      media.checkImage.mockResolvedValue({
        ok: true,
        width: 1080,
        height: 1920,
      });
    });

    it('publishes with sizes from the server check, for 24 hours', async () => {
      const result = await service.publish(
        STORY,
        AUTHOR,
        { caption: '  عرض جديد  ' },
        NOW,
      );
      expect(prisma.story.updateMany).toHaveBeenCalledWith({
        // Still pending and not past its upload deadline
        where: {
          id: STORY,
          status: 'PENDING',
          expiresAt: { gt: NOW },
          // F2: never an editor's draft without its approval
          OR: [{ reviewState: null }, { reviewState: 'APPROVED' }],
        },
        data: {
          status: 'ACTIVE',
          publishedAt: NOW,
          expiresAt: new Date(NOW.getTime() + 24 * 3600 * 1000),
          width: 1080,
          height: 1920,
          durationMs: null,
          caption: 'عرض جديد',
          propertyId: null,
        },
      });
      expect(result).toMatchObject({ id: STORY, viewCount: 0, viewed: true });
      expect(media.checkVideo).not.toHaveBeenCalled();
    });

    it("F2: an editor's draft is refused without its approval", async () => {
      for (const reviewState of [
        'IN_REVIEW',
        'CHANGES_REQUESTED',
        'REJECTED',
      ]) {
        prisma.story.findUnique.mockResolvedValueOnce(pending({ reviewState }));
        await expect(service.publish(STORY, AUTHOR, {}, NOW)).rejects.toThrow(
          ConflictException,
        );
      }
      expect(prisma.story.updateMany).not.toHaveBeenCalled();
    });

    it('F2: an approval publishes a draft in review and writes its record with it', async () => {
      prisma.story.findUnique.mockResolvedValue(
        pending({ reviewState: 'IN_REVIEW' }),
      );
      await service.publish(STORY, AUTHOR, {}, NOW, { byUserId: 'u-rev' });
      const update = callArg<{
        where: Record<string, unknown>;
        data: Record<string, unknown>;
      }>(prisma.story.updateMany);
      expect(update.where).toMatchObject({ reviewState: 'IN_REVIEW' });
      expect(update.data).toMatchObject({
        status: 'ACTIVE',
        reviewState: 'APPROVED',
        reviewedByUserId: 'u-rev',
        publishedByUserId: 'u-rev',
      });
      expect(prisma.storyReview.create).toHaveBeenCalledWith({
        data: {
          storyId: STORY,
          businessIdentityId: AUTHOR,
          byUserId: 'u-rev',
          action: 'APPROVED',
        },
      });
    });

    it('F4: a template is stored cleaned with the story', async () => {
      await service.publish(
        STORY,
        AUTHOR,
        {
          overlay: {
            template: 'special-offer',
            title: '  عرض لفترة محدودة ',
            tag: ' ',
            style: 'red',
            showPrice: false,
          },
        },
        NOW,
      );
      expect(
        callArg<{ data: Record<string, unknown> }>(prisma.story.updateMany).data
          .overlay,
      ).toEqual({
        template: 'special-offer',
        title: 'عرض لفترة محدودة',
        style: 'red',
        showPrice: false,
      });
    });

    it('an empty caption is stored as none', async () => {
      await service.publish(STORY, AUTHOR, { caption: '   ' }, NOW);
      expect(
        callArg<{
          where: Record<string, unknown>;
          data: Record<string, unknown>;
        }>(prisma.story.updateMany).data.caption,
      ).toBeNull();
    });

    it('publishing again returns the story without checking again', async () => {
      prisma.story.findUnique.mockResolvedValue(pending({ status: 'ACTIVE' }));
      await expect(
        service.publish(STORY, AUTHOR, {}, NOW),
      ).resolves.toMatchObject({ id: STORY });
      expect(media.checkImage).not.toHaveBeenCalled();
      expect(prisma.story.updateMany).not.toHaveBeenCalled();
    });

    it("someone else's story is 404", async () => {
      prisma.story.findUnique.mockResolvedValue(
        pending({ identityId: '99999999-9999-4999-8999-999999999999' }),
      );
      await expect(service.publish(STORY, AUTHOR, {}, NOW)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('a deleted story is 404', async () => {
      prisma.story.findUnique.mockResolvedValue(pending({ status: 'DELETED' }));
      await expect(service.publish(STORY, AUTHOR, {}, NOW)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('past the upload deadline is 410', async () => {
      prisma.story.findUnique.mockResolvedValue(pending({ expiresAt: NOW }));
      await expect(service.publish(STORY, AUTHOR, {}, NOW)).rejects.toThrow(
        GoneException,
      );
      expect(media.checkImage).not.toHaveBeenCalled();
    });

    it('a file not uploaded yet is 409 and the story stays pending', async () => {
      media.checkImage.mockResolvedValue({ ok: false, missing: true });
      await expect(service.publish(STORY, AUTHOR, {}, NOW)).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.story.updateMany).not.toHaveBeenCalled();
      expect(storage.deleteKeysReporting).not.toHaveBeenCalled();
    });

    it('a file that fails the check fails the story and its file is deleted', async () => {
      media.checkImage.mockResolvedValue({
        ok: false,
        missing: false,
        reason: 'content_mismatch',
      });
      const error = await service
        .publish(STORY, AUTHOR, {}, NOW)
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(UnprocessableEntityException);
      expect((error as HttpException).getResponse()).toMatchObject({
        code: 'STORY_MEDIA_INVALID',
        reason: 'content_mismatch',
      });
      expect(prisma.story.updateMany).toHaveBeenCalledWith({
        where: { id: STORY, status: 'PENDING' },
        data: {
          status: 'FAILED',
          failureReason: 'content_mismatch',
          expiresAt: NOW,
        },
      });
      expect(storage.deleteKeysReporting).toHaveBeenCalledWith([
        `stories/${AUTHOR}/${STORY}/media.jpg`,
      ]);
    });

    it('a failed story keeps answering 422', async () => {
      prisma.story.findUnique.mockResolvedValue(
        pending({ status: 'FAILED', failureReason: 'too_large' }),
      );
      await expect(service.publish(STORY, AUTHOR, {}, NOW)).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it("a listing must be the author's own and active", async () => {
      prisma.property.findFirst.mockResolvedValue(null);
      await expect(
        service.publish(
          STORY,
          AUTHOR,
          { propertyId: '33333333-3333-4333-8333-333333333333' },
          NOW,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.property.findFirst).toHaveBeenCalledWith({
        where: {
          id: '33333333-3333-4333-8333-333333333333',
          identityId: AUTHOR,
          // «نشر قصة تم البيع» (Business Stories B6)
          OR: [
            { status: 'ACTIVE' },
            { status: 'CLOSED', closing: { reason: { not: 'OTHER' } } },
          ],
        },
        select: { id: true },
      });
      expect(media.checkImage).not.toHaveBeenCalled();
    });

    it('gating is checked again at publish', async () => {
      (assertActiveCompanySubscription as jest.Mock).mockRejectedValue(
        new ForbiddenException({ code: 'SUBSCRIPTION_REQUIRED' }),
      );
      await expect(service.publish(STORY, AUTHOR, {}, NOW)).rejects.toThrow(
        ForbiddenException,
      );
      expect(media.checkImage).not.toHaveBeenCalled();
    });

    it('a parallel publish that already won returns the story', async () => {
      prisma.story.updateMany.mockResolvedValue({ count: 0 });
      prisma.story.findUnique
        .mockResolvedValueOnce(pending())
        .mockResolvedValueOnce({ status: 'ACTIVE' });
      await expect(
        service.publish(STORY, AUTHOR, {}, NOW),
      ).resolves.toMatchObject({ id: STORY });
    });

    it('a state change in between is 409', async () => {
      prisma.story.updateMany.mockResolvedValue({ count: 0 });
      prisma.story.findUnique
        .mockResolvedValueOnce(pending())
        .mockResolvedValueOnce({ status: 'DELETED', expiresAt: NOW });
      await expect(service.publish(STORY, AUTHOR, {}, NOW)).rejects.toThrow(
        ConflictException,
      );
    });

    it('a slot that expired while its file was checked is 410', async () => {
      prisma.story.updateMany.mockResolvedValue({ count: 0 });
      prisma.story.findUnique
        .mockResolvedValueOnce(pending())
        .mockResolvedValueOnce({ status: 'PENDING', expiresAt: NOW });
      await expect(service.publish(STORY, AUTHOR, {}, NOW)).rejects.toThrow(
        GoneException,
      );
    });

    it('checks S3 first, then locks, counts again and activates', async () => {
      await service.publish(STORY, AUTHOR, {}, NOW);
      const s3 = media.checkImage.mock.invocationCallOrder[0];
      const lock = prisma.$executeRaw.mock.invocationCallOrder[0];
      // count calls: 0-1 early check, 2-3 under the lock
      const recount = prisma.story.count.mock.invocationCallOrder[2];
      const activate = prisma.story.updateMany.mock.invocationCallOrder[0];
      expect(s3).toBeLessThan(lock);
      expect(lock).toBeLessThan(recount);
      expect(recount).toBeLessThan(activate);
    });

    it('a limit filled while the file was checked stops the publish', async () => {
      prisma.story.count
        .mockResolvedValueOnce(19)
        .mockResolvedValueOnce(29)
        .mockResolvedValueOnce(19)
        .mockResolvedValueOnce(30);
      const error: unknown = await service
        .publish(STORY, AUTHOR, {}, NOW)
        .catch((e: unknown) => e);
      expect((error as HttpException).getStatus()).toBe(429);
      expect(prisma.story.updateMany).not.toHaveBeenCalled();
    });

    it('a failed file that S3 deleted is recorded as cleared', async () => {
      media.checkImage.mockResolvedValue({
        ok: false,
        missing: false,
        reason: 'too_large',
      });
      await service.publish(STORY, AUTHOR, {}, NOW).catch(() => undefined);
      expect(prisma.story.updateMany).toHaveBeenLastCalledWith({
        where: { id: STORY, mediaDeletedAt: null },
        data: { mediaDeletedAt: NOW },
      });
    });
  });
});
