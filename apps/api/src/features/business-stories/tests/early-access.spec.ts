import { BadRequestException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { PushService } from '../../../core/push/push.service';
import type { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import type { NotificationsService } from '../../notifications/notifications.service';
import type { StoriesMediaService } from '../../stories/stories-media.service';
import type { StoriesService } from '../../stories/stories.service';
import { callArg } from '../../stories/tests/test-utils';
import * as audienceResolver from '../audience/story-audience.resolver';
import { addPublicCopy, assertEarlyAccess } from '../early-access/early-access';
import { StorySchedulerService } from '../scheduling/story-scheduler.service';

jest.mock('../../stories/stories.rules', () => ({
  ...jest.requireActual<Record<string, unknown>>('../../stories/stories.rules'),
  assertCanPublish: jest.fn(),
  assertOwnListing: jest.fn(),
  assertWithinLimits: jest.fn(),
}));

const NOW = new Date('2026-12-21T16:00:00.000Z');
const HOUR = 3600_000;
const COPY_ID = /^[0-9a-f-]{36}$/;

const media = {
  mediaKeyFor: jest.fn(
    (identityId: string, storyId: string) =>
      `stories/${identityId}/${storyId}/media.mp4`,
  ),
  posterKeyFor: jest.fn(
    (identityId: string, storyId: string) =>
      `stories/${identityId}/${storyId}/poster.jpg`,
  ),
};

const original = {
  identityId: 'biz',
  identity: { userId: 'biz-user' },
  mediaType: 'VIDEO',
  mediaContentType: 'video/mp4',
  mediaSizeBytes: 5_000_000,
  posterKey: 'stories/biz/st1/poster.jpg',
  posterSizeBytes: 40_000,
  mediaBucket: 'stories-uae',
  mediaRegion: 'me-central-1',
  width: 720,
  height: 1280,
  durationMs: 20_000,
  caption: 'فيلا جديدة',
};

function copyTx() {
  return {
    story: {
      update: jest.fn().mockResolvedValue(original),
      create: jest.fn(),
    },
    property: { findUnique: jest.fn().mockResolvedValue({ status: 'ACTIVE' }) },
  };
}

describe('B7 «وصول مبكر»: who may ask for it', () => {
  it('nothing asked: nothing to check', () => {
    expect(() => assertEarlyAccess(undefined, undefined)).not.toThrow();
  });

  it('24, 48 or 72 hours, with a private audience', () => {
    for (const hours of [24, 48, 72]) {
      expect(() =>
        assertEarlyAccess(hours, { mode: 'ALL_CLIENTS' } as never),
      ).not.toThrow();
    }
  });

  it('refused for everyone, without an audience, or another length', () => {
    expect(() => assertEarlyAccess(48, undefined)).toThrow(BadRequestException);
    expect(() => assertEarlyAccess(48, { mode: 'EVERYONE' } as never)).toThrow(
      'الوصول المبكر يكون لجمهور خاص',
    );
    expect(() => assertEarlyAccess(36, { mode: 'SELECTED' } as never)).toThrow(
      '24 أو 48 أو 72',
    );
  });
});

describe('B7: the public copy', () => {
  it('marks when the original goes public and schedules its copy for then', async () => {
    const tx = copyTx();
    await addPublicCopy(tx as unknown as Prisma.TransactionClient, media, {
      originalId: 'st1',
      hours: 48,
      choices: {
        propertyId: 'p1',
        poll: { question: 'أي؟', options: ['أ', 'ب'] },
        questionsEnabled: true,
        investment: { annualRent: 6000 },
      },
      now: NOW,
    });
    const publicAt = new Date(NOW.getTime() + 48 * HOUR);
    expect(tx.story.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'st1' },
        data: { publicAt },
      }),
    );
    const data = callArg<{ data: Record<string, unknown> }>(
      tx.story.create,
    ).data;
    const copyId = data.id as string;
    expect(copyId).toMatch(COPY_ID);
    expect(copyId).not.toBe('st1');
    expect(data).toMatchObject({
      identityId: 'biz',
      status: 'SCHEDULED',
      // Its own keys: the scheduler copies the files to them
      mediaKey: `stories/biz/${copyId}/media.mp4`,
      posterKey: `stories/biz/${copyId}/poster.jpg`,
      mediaBucket: 'stories-uae',
      mediaRegion: 'me-central-1',
      width: 720,
      durationMs: 20_000,
      caption: 'فيلا جديدة',
      publishAt: publicAt,
      expiresAt: publicAt,
      earlyAccessOfId: 'st1',
      schedule: {
        create: {
          createdByUserId: 'biz-user',
          // For everyone: no audience; the ad must still be live then
          options: {
            propertyId: 'p1',
            listingActive: true,
            poll: { question: 'أي؟', options: ['أ', 'ب'] },
            questionsEnabled: true,
            // B8: the same figures
            investment: { annualRent: 6000 },
          },
        },
      },
    });
  });

  it("the copy is part of its original's campaign (E1)", async () => {
    const tx = copyTx();
    tx.story.update.mockResolvedValue({ ...original, campaignId: 'cmp1' });
    await addPublicCopy(tx as unknown as Prisma.TransactionClient, media, {
      originalId: 'st1',
      hours: 24,
      choices: {},
      now: NOW,
    });
    expect(
      callArg<{ select: Record<string, unknown> }>(tx.story.update).select,
    ).toMatchObject({ campaignId: true });
    expect(
      callArg<{ data: Record<string, unknown> }>(tx.story.create).data,
    ).toMatchObject({ campaignId: 'cmp1' });
  });

  it('a photo has no poster; an ad that was not live is not required to be', async () => {
    const tx = copyTx();
    tx.story.update.mockResolvedValue({ ...original, posterKey: null });
    tx.property.findUnique.mockResolvedValue({ status: 'EXPIRED' });
    await addPublicCopy(tx as unknown as Prisma.TransactionClient, media, {
      originalId: 'st1',
      hours: 24,
      choices: { propertyId: 'p1' },
      now: NOW,
    });
    const data = callArg<{ data: Record<string, unknown> }>(
      tx.story.create,
    ).data;
    expect(data.posterKey).toBeNull();
    expect(data.publishAt).toEqual(new Date(NOW.getTime() + 24 * HOUR));
    expect(
      (data.schedule as { create: { options: object } }).create.options,
    ).toEqual({ propertyId: 'p1', listingActive: false });
  });
});

describe('B7: the scheduler and early access', () => {
  const claim = { storyId: 'copy1', revision: 0, attempts: 1 };
  const AT = new Date(NOW.getTime() - 30_000);

  function setup(story: Record<string, unknown>) {
    const tx = {
      $executeRaw: jest.fn(),
      storySchedule: {
        findUnique: jest.fn().mockResolvedValue({ revision: 0 }),
      },
      story: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        update: jest.fn().mockResolvedValue(original),
        create: jest.fn(),
      },
      property: {
        findUnique: jest.fn().mockResolvedValue({ status: 'ACTIVE' }),
      },
      storyPoll: { create: jest.fn() },
      storyPriceDrop: { create: jest.fn() },
      storyInvestment: { create: jest.fn() },
      storyAudienceMember: { createMany: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
      story: {
        findUnique: jest.fn().mockResolvedValue(story),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      storySchedule: { update: jest.fn() },
      property: {
        findUnique: jest.fn().mockResolvedValue({ status: 'ACTIVE' }),
      },
      session: { findMany: jest.fn().mockResolvedValue([]) },
    };
    const storage = { copyKey: jest.fn() };
    const mediaService = {
      ...media,
      storageFor: jest.fn(() => storage),
      keysOf: jest.fn((s: { mediaKey: string }) => [s.mediaKey]),
    };
    const notifications = { create: jest.fn() };
    const service = new StorySchedulerService(
      prisma as unknown as PrismaService,
      { deleteMediaNow: jest.fn() } as unknown as StoriesService,
      mediaService as unknown as StoriesMediaService,
      {
        isEnabled: jest.fn().mockResolvedValue(true),
      } as unknown as FeatureFlagsService,
      notifications as unknown as NotificationsService,
      { sendToTokens: jest.fn() } as unknown as PushService,
    );
    return { tx, prisma, storage, mediaService, notifications, service };
  }

  const scheduled = (
    over: Record<string, unknown> = {},
    options: object = {},
  ) => ({
    id: 'copy1',
    identityId: 'biz',
    status: 'SCHEDULED',
    publishAt: AT,
    caption: 'فيلا جديدة',
    mediaKey: 'stories/biz/copy1/media.mp4',
    posterKey: 'stories/biz/copy1/poster.jpg',
    mediaBucket: 'stories-uae',
    mediaRegion: 'me-central-1',
    identity: {
      userId: 'biz-user',
      user: { isDisabled: false, isBlocked: false },
    },
    schedule: { options, revision: 0, attempts: 1 },
    earlyAccessOfId: null,
    earlyAccessOf: null,
    ...over,
  });

  const liveOriginal = {
    status: 'ACTIVE',
    mediaKey: 'stories/biz/st1/media.mp4',
    posterKey: 'stories/biz/st1/poster.jpg',
    mediaBucket: 'stories-uae',
    mediaRegion: 'me-central-1',
    mediaDeletedAt: null,
  };

  it('a public copy takes its original files, then goes live for everyone', async () => {
    const { tx, storage, mediaService, service } = setup(
      scheduled({ earlyAccessOfId: 'st1', earlyAccessOf: liveOriginal }),
    );
    await expect(service.publishOne(claim, NOW)).resolves.toBe('published');
    expect(mediaService.storageFor).toHaveBeenCalledWith(liveOriginal);
    expect(storage.copyKey).toHaveBeenCalledWith(
      'stories/biz/st1/media.mp4',
      'stories/biz/copy1/media.mp4',
    );
    expect(storage.copyKey).toHaveBeenCalledWith(
      'stories/biz/st1/poster.jpg',
      'stories/biz/copy1/poster.jpg',
    );
    const data = callArg<{ data: Record<string, unknown> }>(
      tx.story.updateMany,
    ).data;
    expect(data.status).toBe('ACTIVE');
    // For everyone: no audience written, no copy of the copy
    expect(data.audience).toBeUndefined();
    expect(tx.storyAudienceMember.createMany).not.toHaveBeenCalled();
    expect(tx.story.create).not.toHaveBeenCalled();
  });

  it('its original deleted meanwhile: it fails and says why, nothing copied', async () => {
    const { tx, prisma, storage, notifications, service } = setup(
      scheduled({
        earlyAccessOfId: 'st1',
        earlyAccessOf: { ...liveOriginal, status: 'DELETED' },
      }),
    );
    await expect(service.publishOne(claim, NOW)).resolves.toBe('failed');
    expect(storage.copyKey).not.toHaveBeenCalled();
    expect(tx.story.updateMany).not.toHaveBeenCalled();
    expect(prisma.story.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'FAILED',
          failureReason: 'schedule:original',
        }) as unknown,
      }),
    );
    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({
        body: 'حُذفت القصة الأصلية قبل أن تصبح للجميع',
      }),
    );
  });

  it('S3 refusing the copy is retried, not failed', async () => {
    const { storage, service } = setup(
      scheduled({ earlyAccessOfId: 'st1', earlyAccessOf: liveOriginal }),
    );
    storage.copyKey.mockRejectedValueOnce(new Error('SlowDown'));
    await expect(service.publishOne(claim, NOW)).resolves.toBe('retry');
  });

  it('a story scheduled with «وصول مبكر» goes live private and adds its copy', async () => {
    jest.spyOn(audienceResolver, 'resolveStoryAudience').mockResolvedValue({
      audience: 'ALL_CLIENTS',
      spec: { mode: 'ALL_CLIENTS', clientIds: [], listIds: [] },
      members: [{ viewerIdentityId: 'client1', reason: 'client' }],
    } as never);
    const { tx, storage, service } = setup(
      scheduled(
        { id: 'st1', mediaKey: 'stories/biz/st1/media.mp4' },
        { audience: { mode: 'ALL_CLIENTS' }, earlyAccessHours: 72 },
      ),
    );
    await expect(
      service.publishOne({ ...claim, storyId: 'st1' }, NOW),
    ).resolves.toBe('published');
    expect(storage.copyKey).not.toHaveBeenCalled();
    expect(tx.story.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'st1' },
        data: { publicAt: new Date(NOW.getTime() + 72 * HOUR) },
      }),
    );
    expect(tx.story.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        status: 'SCHEDULED',
        earlyAccessOfId: 'st1',
      }) as unknown,
    });
  });
});
