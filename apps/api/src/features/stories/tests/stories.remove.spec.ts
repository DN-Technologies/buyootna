import { HttpException, NotFoundException } from '@nestjs/common';

import type { StoriesService } from '../stories.service';
import { deletedRowKeptUntil } from '../stories.service';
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

/** Deleting a story: files at once, the row kept counting for 24 hours. */
describe('StoriesService: deleting', () => {
  const harness = setupStoriesService();
  const { prisma, storage } = harness;
  let service: StoriesService;
  beforeEach(() => {
    service = harness.service;
  });

  describe('remove', () => {
    const publishedAt = new Date('2026-10-20T10:00:00.000Z');

    it('deletes the files at once but keeps the row counting for 24 hours', async () => {
      prisma.story.findUnique.mockResolvedValue(
        pending({ status: 'ACTIVE', publishedAt }),
      );
      await service.remove(STORY, AUTHOR, NOW);
      expect(prisma.story.updateMany).toHaveBeenNthCalledWith(1, {
        where: {
          id: STORY,
          status: { in: ['PENDING', 'ACTIVE', 'SCHEDULED'] },
        },
        data: {
          status: 'DELETED',
          deletedAt: NOW,
          // publishedAt + 24h: still inside the rolling publish count
          expiresAt: new Date('2026-10-21T10:00:00.000Z'),
        },
      });
      expect(storage.deleteKeysReporting).toHaveBeenCalledWith([
        `stories/${AUTHOR}/${STORY}/media.jpg`,
      ]);
      // B7: a public copy still waiting goes with it (no files yet)
      expect(prisma.story.updateMany).toHaveBeenNthCalledWith(2, {
        where: { earlyAccessOfId: STORY, status: 'SCHEDULED' },
        data: {
          status: 'DELETED',
          deletedAt: NOW,
          expiresAt: NOW,
          mediaDeletedAt: NOW,
        },
      });
      expect(prisma.story.updateMany).toHaveBeenNthCalledWith(3, {
        where: { id: STORY, mediaDeletedAt: null },
        data: { mediaDeletedAt: NOW },
      });
    });

    it('if S3 fails, the files are left for the cleanup to retry', async () => {
      prisma.story.findUnique.mockResolvedValue(
        pending({ status: 'ACTIVE', publishedAt }),
      );
      storage.deleteKeysReporting.mockResolvedValueOnce({
        failed: [`stories/${AUTHOR}/${STORY}/media.jpg`],
      });
      await service.remove(STORY, AUTHOR, NOW);
      // Marked deleted (with any public copy), but not recorded as cleared
      expect(prisma.story.updateMany).toHaveBeenCalledTimes(2);
    });

    it('a story never published goes at once', async () => {
      prisma.story.findUnique.mockResolvedValue(pending({ publishedAt: null }));
      await service.remove(STORY, AUTHOR, NOW);
      expect(prisma.story.updateMany).toHaveBeenNthCalledWith(1, {
        where: {
          id: STORY,
          status: { in: ['PENDING', 'ACTIVE', 'SCHEDULED'] },
        },
        data: { status: 'DELETED', deletedAt: NOW, expiresAt: NOW },
      });
    });

    it('a scheduled story (Business Stories F3) is deleted with its files, never left waiting without them', async () => {
      prisma.story.findUnique.mockResolvedValue(
        pending({ status: 'SCHEDULED', publishedAt: null }),
      );
      await service.remove(STORY, AUTHOR, NOW);
      expect(prisma.story.updateMany).toHaveBeenNthCalledWith(1, {
        where: {
          id: STORY,
          status: { in: ['PENDING', 'ACTIVE', 'SCHEDULED'] },
        },
        data: { status: 'DELETED', deletedAt: NOW, expiresAt: NOW },
      });
      expect(storage.deleteKeysReporting).toHaveBeenCalled();
    });

    it('deleting then posting again still meets the 24-hour publish limit', async () => {
      // The publish count has no status filter, so the kept deleted rows
      // are counted; 30 of them refuse the next upload
      prisma.story.count.mockResolvedValueOnce(0).mockResolvedValueOnce(30);
      const error: unknown = await service
        .createUpload(
          AUTHOR,
          { mediaType: 'IMAGE', contentType: 'image/jpeg', sizeBytes: 1 },
          NOW,
        )
        .catch((e: unknown) => e);
      expect((error as HttpException).getStatus()).toBe(429);
      const publishCount = callArg<{ where: Record<string, unknown> }>(
        prisma.story.count,
        1,
      ).where;
      expect(publishCount).toEqual({
        identityId: AUTHOR,
        publishedAt: { gt: new Date(NOW.getTime() - 24 * 3600 * 1000) },
      });
      expect(publishCount).not.toHaveProperty('status');
    });

    it('deleting again does nothing', async () => {
      prisma.story.findUnique.mockResolvedValue(pending({ status: 'DELETED' }));
      await service.remove(STORY, AUTHOR, NOW);
      expect(prisma.story.updateMany).not.toHaveBeenCalled();
    });

    it("someone else's story is 404", async () => {
      prisma.story.findUnique.mockResolvedValue(
        pending({ identityId: '99999999-9999-4999-8999-999999999999' }),
      );
      await expect(service.remove(STORY, AUTHOR, NOW)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('deletedRowKeptUntil', () => {
    it('a published story: publishedAt + 24h', () => {
      expect(
        deletedRowKeptUntil(new Date('2026-10-20T10:00:00.000Z'), NOW),
      ).toEqual(new Date('2026-10-21T10:00:00.000Z'));
    });
    it('never earlier than now', () => {
      expect(
        deletedRowKeptUntil(new Date('2026-10-18T10:00:00.000Z'), NOW),
      ).toEqual(NOW);
    });
    it('never published: now', () => {
      expect(deletedRowKeptUntil(null, NOW)).toEqual(NOW);
    });
  });
});
