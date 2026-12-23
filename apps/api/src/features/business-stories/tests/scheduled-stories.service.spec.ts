import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { callArg } from '../../stories/tests/test-utils';
import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { StoriesMediaService } from '../../stories/stories-media.service';
import type { StoriesService } from '../../stories/stories.service';
import * as audienceResolver from '../audience/story-audience.resolver';
import * as priceDropRules from '../listings/price-drop.rules';
import { ScheduledStoriesService } from '../scheduling/scheduled-stories.service';
import {
  checkPublishAt,
  failureOf,
  SCHEDULE_TEXT,
} from '../scheduling/schedule.rules';

jest.mock('../../stories/stories.rules', () => ({
  ...jest.requireActual<Record<string, unknown>>('../../stories/stories.rules'),
  assertCanPublish: jest.fn(),
  assertOwnListing: jest.fn(),
}));
// eslint-disable-next-line @typescript-eslint/no-require-imports
const rules = require('../../stories/stories.rules') as {
  assertCanPublish: jest.Mock;
  assertOwnListing: jest.Mock;
};

const NOW = new Date('2026-12-20T10:00:00.000Z');
const IN_1H = new Date(NOW.getTime() + 3600_000).toISOString();
const biz = { userId: 'biz-user', identityId: 'biz' };
const STORY = 'st1';

const pending = (over: Record<string, unknown> = {}) => ({
  id: STORY,
  identityId: 'biz',
  status: 'PENDING',
  mediaType: 'IMAGE',
  mediaKey: 'stories/biz/st1/media.jpg',
  mediaBucket: null,
  mediaRegion: null,
  posterKey: null,
  posterSizeBytes: null,
  mediaContentType: 'image/jpeg',
  mediaSizeBytes: 1000,
  expiresAt: new Date(NOW.getTime() + 10 * 60_000),
  failureReason: null,
  ...over,
});

const scheduledRow = (over: Record<string, unknown> = {}) => ({
  id: STORY,
  identityId: 'biz',
  status: 'SCHEDULED',
  mediaType: 'IMAGE',
  mediaKey: 'stories/biz/st1/media.jpg',
  posterKey: null,
  mediaBucket: null,
  mediaRegion: null,
  mediaDeletedAt: null,
  caption: 'عرض',
  publishAt: new Date(IN_1H),
  expiresAt: new Date(IN_1H),
  failureReason: null,
  schedule: { options: {}, claimedUntil: null },
  ...over,
});

function setup() {
  const tx = {
    $executeRaw: jest.fn(),
    story: {
      count: jest.fn().mockResolvedValue(0),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      findUnique: jest.fn(),
    },
    storySchedule: { create: jest.fn(), update: jest.fn() },
  };
  const prisma = {
    $transaction: jest.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
    story: {
      findUnique: jest.fn().mockResolvedValue(pending()),
      findUniqueOrThrow: jest.fn().mockResolvedValue(scheduledRow()),
      findMany: jest.fn().mockResolvedValue([]),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    property: {
      findUnique: jest.fn().mockResolvedValue({ status: 'ACTIVE' }),
      findFirst: jest.fn().mockResolvedValue({ id: 'p1' }),
    },
    campaign: {
      findFirst: jest.fn().mockResolvedValue({ id: 'cmp1', status: 'DRAFT' }),
    },
  };
  const stories = {
    verifyUploadedMedia: jest
      .fn()
      .mockResolvedValue({ width: 1080, height: 1920, durationMs: null }),
    deleteMediaNow: jest.fn(),
  };
  const media = {
    linksFor: jest.fn().mockResolvedValue({
      mediaUrl: 'https://m',
      posterUrl: null,
      urlExpiresAt: new Date(NOW.getTime() + 3600_000),
    }),
    keysOf: jest.fn((s: { mediaKey: string }) => [s.mediaKey]),
  };
  const service = new ScheduledStoriesService(
    prisma as unknown as PrismaService,
    stories as unknown as StoriesService,
    media as unknown as StoriesMediaService,
  );
  return { tx, prisma, stories, media, service };
}

beforeEach(() => {
  jest.restoreAllMocks();
  rules.assertCanPublish.mockReset().mockResolvedValue(undefined);
  rules.assertOwnListing.mockReset().mockResolvedValue(undefined);
});

describe('checkPublishAt (F3)', () => {
  it('5 minutes to 30 days ahead', () => {
    expect(checkPublishAt(IN_1H, NOW).toISOString()).toBe(IN_1H);
    const at5 = new Date(NOW.getTime() + 5 * 60_000).toISOString();
    expect(checkPublishAt(at5, NOW).toISOString()).toBe(at5);
    const day30 = new Date(NOW.getTime() + 30 * 86400_000).toISOString();
    expect(checkPublishAt(day30, NOW).toISOString()).toBe(day30);
  });

  it.each([
    ['in the past', new Date(NOW.getTime() - 60_000), SCHEDULE_TEXT.tooSoon],
    ['now', NOW, SCHEDULE_TEXT.tooSoon],
    [
      'in 4 minutes',
      new Date(NOW.getTime() + 4 * 60_000),
      SCHEDULE_TEXT.tooSoon,
    ],
    [
      '31 days ahead',
      new Date(NOW.getTime() + 31 * 86400_000),
      SCHEDULE_TEXT.tooFar,
    ],
  ])('%s is refused', (_, at, message) => {
    expect(() => checkPublishAt(at.toISOString(), NOW)).toThrow(
      new BadRequestException(message),
    );
  });

  it('a failure code reads back as its Arabic reason; others are not schedule failures', () => {
    expect(failureOf('schedule:listing')).toEqual({
      reason: 'listing',
      message: 'الإعلان المرتبط بها لم يعد متاحاً',
    });
    expect(failureOf('too_long')).toBeNull();
    expect(failureOf('schedule:nonsense')).toBeNull();
    expect(failureOf(null)).toBeNull();
  });
});

describe('ScheduledStoriesService.schedule (F3)', () => {
  it('checks the file now and waits as SCHEDULED with the options kept', async () => {
    const { tx, stories, service } = setup();
    const resolve = jest
      .spyOn(audienceResolver, 'resolveStoryAudience')
      .mockResolvedValue({
        audience: 'SELECTED',
        spec: { mode: 'SELECTED', clientIds: ['c1'], listIds: [] },
        members: [{ viewerIdentityId: 'v1', reason: 'client' }],
      } as never);
    const audience = { mode: 'SELECTED' as const, clientIds: ['c1'] };
    const poll = { question: 'أي؟', options: ['أ', 'ب'], showResults: true };
    const dto = {
      publishAt: IN_1H,
      caption: '  عرض  ',
      propertyId: 'p1',
      audience,
      poll,
      questionsEnabled: true,
    };
    const out = await service.schedule(biz, STORY, dto, NOW);

    expect(stories.verifyUploadedMedia).toHaveBeenCalled();
    // Resolved to refuse a bad choice, but no members are written now
    expect(resolve).toHaveBeenCalledWith(expect.anything(), 'biz', audience);
    expect(tx.story.updateMany).toHaveBeenCalledWith({
      where: {
        id: STORY,
        status: 'PENDING',
        expiresAt: { gt: NOW },
        // F2: never an editor's draft without its approval
        OR: [{ reviewState: null }, { reviewState: 'APPROVED' }],
      },
      data: expect.objectContaining({
        status: 'SCHEDULED',
        publishAt: new Date(IN_1H),
        expiresAt: new Date(IN_1H),
        caption: 'عرض',
        width: 1080,
      }) as unknown,
    });
    // The ad isn't linked on the row until it's published
    const data = callArg<{ data: object }>(tx.story.updateMany).data;
    expect(data).not.toHaveProperty('propertyId');
    expect(data).not.toHaveProperty('audience');
    expect(tx.storySchedule.create).toHaveBeenCalledWith({
      data: {
        storyId: STORY,
        createdByUserId: 'biz-user',
        options: {
          propertyId: 'p1',
          listingActive: true,
          audience,
          poll,
          questionsEnabled: true,
        },
      },
    });
    expect(out.status).toBe('SCHEDULED');
  });

  it('«فرصة استثمارية»: the rent a year is kept with the options (B8)', async () => {
    const { tx, service } = setup();
    await service.schedule(
      biz,
      STORY,
      {
        publishAt: IN_1H,
        propertyId: 'p1',
        investment: { rent: 1000, period: 'MONTHLY' },
      },
      NOW,
    );
    expect(
      callArg<{ data: { options: object } }>(tx.storySchedule.create).data
        .options,
    ).toEqual({
      propertyId: 'p1',
      listingActive: true,
      investment: { annualRent: 12000 },
    });
  });

  it('«ضمن حملة»: kept on the story now, not in its options (E1)', async () => {
    const { prisma, tx, service } = setup();
    await service.schedule(
      biz,
      STORY,
      { publishAt: IN_1H, campaignId: 'cmp1' },
      NOW,
    );
    expect(prisma.campaign.findFirst).toHaveBeenCalledWith({
      where: { id: 'cmp1', businessIdentityId: 'biz' },
      select: { id: true, status: true },
    });
    expect(
      callArg<{ data: Record<string, unknown> }>(tx.story.updateMany).data,
    ).toMatchObject({ status: 'SCHEDULED', campaignId: 'cmp1' });
    expect(
      callArg<{ data: { options: object } }>(tx.storySchedule.create).data
        .options,
    ).toEqual({});
  });

  it('a paused campaign takes it, held until it resumes (E3)', async () => {
    const { prisma, tx, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue({
      id: 'cmp1',
      status: 'PAUSED',
    });
    await service.schedule(
      biz,
      STORY,
      { publishAt: IN_1H, campaignId: 'cmp1' },
      NOW,
    );
    expect(
      callArg<{ data: Record<string, unknown> }>(tx.story.updateMany).data,
    ).toMatchObject({ campaignId: 'cmp1', campaignPausedAt: NOW });
  });

  it('an archived campaign: refused before anything is read from S3 (E1)', async () => {
    const { prisma, stories, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue({
      id: 'cmp1',
      status: 'ARCHIVED',
    });
    await expect(
      service.schedule(
        biz,
        STORY,
        { publishAt: IN_1H, campaignId: 'cmp1' },
        NOW,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(stories.verifyUploadedMedia).not.toHaveBeenCalled();
  });

  it('figures on an ad that is not a live sale ad: refused now (B8)', async () => {
    const { prisma, stories, service } = setup();
    prisma.property.findFirst.mockResolvedValue(null);
    await expect(
      service.schedule(
        biz,
        STORY,
        {
          publishAt: IN_1H,
          propertyId: 'p1',
          investment: { rent: 1000, period: 'MONTHLY' },
        },
        NOW,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(stories.verifyUploadedMedia).not.toHaveBeenCalled();
  });

  it('a time in the past is refused before anything is read from S3', async () => {
    const { stories, tx, service } = setup();
    await expect(
      service.schedule(
        biz,
        STORY,
        { publishAt: new Date(NOW.getTime() - 1000).toISOString() },
        NOW,
      ),
    ).rejects.toThrow(SCHEDULE_TEXT.tooSoon);
    expect(stories.verifyUploadedMedia).not.toHaveBeenCalled();
    expect(tx.story.updateMany).not.toHaveBeenCalled();
  });

  it('30 already waiting: 409, nothing changes', async () => {
    const { tx, service } = setup();
    tx.story.count.mockResolvedValue(30);
    await expect(
      service.schedule(biz, STORY, { publishAt: IN_1H }, NOW),
    ).rejects.toThrow(ConflictException);
    expect(tx.story.updateMany).not.toHaveBeenCalled();
    expect(tx.storySchedule.create).not.toHaveBeenCalled();
  });

  it('refused like publish: not a publisher, a foreign ad, no price drop, empty audience', async () => {
    const { service } = setup();
    rules.assertCanPublish.mockRejectedValueOnce(new ForbiddenException());
    await expect(
      service.schedule(biz, STORY, { publishAt: IN_1H }, NOW),
    ).rejects.toThrow(ForbiddenException);

    rules.assertOwnListing.mockRejectedValueOnce(new BadRequestException());
    await expect(
      service.schedule(biz, STORY, { publishAt: IN_1H, propertyId: 'p9' }, NOW),
    ).rejects.toThrow(BadRequestException);

    jest
      .spyOn(priceDropRules, 'requirePriceDrop')
      .mockRejectedValueOnce(new ConflictException());
    await expect(
      service.schedule(
        biz,
        STORY,
        { publishAt: IN_1H, propertyId: 'p1', priceDrop: true },
        NOW,
      ),
    ).rejects.toThrow(ConflictException);

    jest
      .spyOn(audienceResolver, 'resolveStoryAudience')
      .mockRejectedValueOnce(new BadRequestException('empty'));
    await expect(
      service.schedule(
        biz,
        STORY,
        { publishAt: IN_1H, audience: { mode: 'ALL_CLIENTS' } },
        NOW,
      ),
    ).rejects.toThrow('empty');
  });

  it("someone else's, a deleted or a published story: 404 / 409; a repeat returns it", async () => {
    const { prisma, tx, service } = setup();
    prisma.story.findUnique.mockResolvedValueOnce(
      pending({ identityId: 'other' }),
    );
    await expect(
      service.schedule(biz, STORY, { publishAt: IN_1H }, NOW),
    ).rejects.toThrow(NotFoundException);
    prisma.story.findUnique.mockResolvedValueOnce(
      pending({ status: 'ACTIVE' }),
    );
    await expect(
      service.schedule(biz, STORY, { publishAt: IN_1H }, NOW),
    ).rejects.toThrow(ConflictException);
    prisma.story.findUnique.mockResolvedValueOnce(
      pending({ status: 'SCHEDULED' }),
    );
    await expect(
      service.schedule(biz, STORY, { publishAt: IN_1H }, NOW),
    ).resolves.toMatchObject({ id: STORY, status: 'SCHEDULED' });
    expect(tx.story.updateMany).not.toHaveBeenCalled();
  });

  it("F2: an editor's draft can't be scheduled (only its approval publishes it)", async () => {
    const { prisma, tx, service } = setup();
    prisma.story.findUnique.mockResolvedValueOnce(
      pending({ reviewState: 'IN_REVIEW' }),
    );
    await expect(
      service.schedule(biz, STORY, { publishAt: IN_1H }, NOW),
    ).rejects.toThrow('بانتظار المراجعة');
    expect(tx.story.updateMany).not.toHaveBeenCalled();
  });

  it('a slot past its upload window: 410', async () => {
    const { prisma, service } = setup();
    prisma.story.findUnique.mockResolvedValueOnce(pending({ expiresAt: NOW }));
    await expect(
      service.schedule(biz, STORY, { publishAt: IN_1H }, NOW),
    ).rejects.toMatchObject({ status: 410 });
  });
});

describe('ScheduledStoriesService.list / reschedule / cancel (F3)', () => {
  it('lists waiting ones first, with a preview link; a failed one with why and no link', async () => {
    const { prisma, media, service } = setup();
    prisma.story.findMany.mockResolvedValue([
      scheduledRow({
        id: 'f1',
        status: 'FAILED',
        failureReason: 'schedule:subscription',
        mediaDeletedAt: NOW,
        publishAt: new Date(NOW.getTime() - 60_000),
      }),
      scheduledRow({
        schedule: {
          options: { propertyId: 'p1', poll: {} },
          claimedUntil: null,
        },
      }),
    ]);
    const out = await service.list(biz, NOW);
    expect(out.items.map((i) => i.id)).toEqual([STORY, 'f1']);
    expect(out.items[0]).toMatchObject({
      previewUrl: 'https://m',
      linked: true,
      poll: true,
      private: false,
      failure: null,
    });
    expect(out.items[1]).toMatchObject({
      status: 'FAILED',
      previewUrl: null,
      failure: { reason: 'subscription', message: 'انتهى اشتراك شركتك' },
    });
    expect(media.linksFor).toHaveBeenCalledTimes(1);
    expect(media.linksFor).toHaveBeenCalledWith(expect.anything(), NOW, {
      afterExpiry: true,
    });
    expect(out.limits).toEqual({
      maxScheduled: 30,
      maxDaysAhead: 30,
      minLeadMinutes: 5,
    });
    // Only the persona's own
    expect(
      callArg<{ where: Record<string, unknown> }>(prisma.story.findMany).where
        .identityId,
    ).toBe('biz');
  });

  it('moves the time and bumps the revision (a run started before publishes nothing)', async () => {
    const { tx, service } = setup();
    tx.story.findUnique.mockResolvedValue({
      identityId: 'biz',
      status: 'SCHEDULED',
      schedule: { claimedUntil: null },
    });
    const later = new Date(NOW.getTime() + 2 * 3600_000).toISOString();
    await service.reschedule(biz, STORY, { publishAt: later }, NOW);
    expect(tx.$executeRaw).toHaveBeenCalled();
    expect(tx.story.updateMany).toHaveBeenCalledWith({
      where: { id: STORY, status: 'SCHEDULED' },
      data: { publishAt: new Date(later), expiresAt: new Date(later) },
    });
    expect(tx.storySchedule.update).toHaveBeenCalledWith({
      where: { storyId: STORY },
      data: { revision: { increment: 1 }, claimedUntil: null, attempts: 0 },
    });
  });

  it('refuses to move one being published, already published, or not its own', async () => {
    const { tx, service } = setup();
    tx.story.findUnique.mockResolvedValueOnce({
      identityId: 'biz',
      status: 'SCHEDULED',
      schedule: { claimedUntil: new Date(NOW.getTime() + 60_000) },
    });
    await expect(
      service.reschedule(biz, STORY, { publishAt: IN_1H }, NOW),
    ).rejects.toMatchObject({ response: { code: 'STORY_PUBLISHING' } });
    tx.story.findUnique.mockResolvedValueOnce({
      identityId: 'biz',
      status: 'ACTIVE',
      schedule: { claimedUntil: null },
    });
    await expect(
      service.reschedule(biz, STORY, { publishAt: IN_1H }, NOW),
    ).rejects.toMatchObject({ response: { code: 'STORY_ALREADY_PUBLISHED' } });
    tx.story.findUnique.mockResolvedValueOnce({
      identityId: 'other',
      status: 'SCHEDULED',
      schedule: { claimedUntil: null },
    });
    await expect(
      service.reschedule(biz, STORY, { publishAt: IN_1H }, NOW),
    ).rejects.toThrow(NotFoundException);
    expect(tx.story.updateMany).not.toHaveBeenCalled();
  });

  it('cancel: deleted only while still SCHEDULED, then its files', async () => {
    const { prisma, stories, service } = setup();
    prisma.story.findUnique.mockResolvedValue(scheduledRow());
    await service.cancel(biz, STORY, NOW);
    expect(prisma.story.updateMany).toHaveBeenCalledWith({
      where: { id: STORY, status: 'SCHEDULED' },
      data: { status: 'DELETED', deletedAt: NOW, expiresAt: NOW },
    });
    expect(stories.deleteMediaNow).toHaveBeenCalledWith(
      STORY,
      ['stories/biz/st1/media.jpg'],
      expect.anything(),
      NOW,
    );
  });

  it('cancel: published meanwhile → 409 and nothing deleted; a failed one leaves the list', async () => {
    const { prisma, stories, service } = setup();
    prisma.story.findUnique.mockResolvedValueOnce(scheduledRow());
    prisma.story.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(service.cancel(biz, STORY, NOW)).rejects.toThrow(
      ConflictException,
    );
    expect(stories.deleteMediaNow).not.toHaveBeenCalled();

    prisma.story.findUnique.mockResolvedValueOnce(
      scheduledRow({ status: 'FAILED' }),
    );
    await service.cancel(biz, STORY, NOW);
    expect(prisma.story.updateMany).toHaveBeenLastCalledWith({
      where: { id: STORY, status: 'FAILED' },
      data: { expiresAt: NOW },
    });

    prisma.story.findUnique.mockResolvedValueOnce(
      scheduledRow({ identityId: 'other' }),
    );
    await expect(service.cancel(biz, STORY, NOW)).rejects.toThrow(
      NotFoundException,
    );
    // A story never scheduled isn't cancelled here
    prisma.story.findUnique.mockResolvedValueOnce(
      scheduledRow({ schedule: null }),
    );
    await expect(service.cancel(biz, STORY, NOW)).rejects.toThrow(
      NotFoundException,
    );
  });
});
