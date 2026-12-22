import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

import { callArg } from '../../stories/tests/test-utils';
import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { PushService } from '../../../core/push/push.service';
import type { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import type { NotificationsService } from '../../notifications/notifications.service';
import type { StoriesMediaService } from '../../stories/stories-media.service';
import type { StoriesService } from '../../stories/stories.service';
import * as audienceResolver from '../audience/story-audience.resolver';
import * as priceDropRules from '../listings/price-drop.rules';
import {
  SCHEDULE_FAILED_ROUTE,
  StorySchedulerService,
} from '../scheduling/story-scheduler.service';

jest.mock('../../stories/stories.rules', () => ({
  ...jest.requireActual<Record<string, unknown>>('../../stories/stories.rules'),
  assertCanPublish: jest.fn(),
  assertOwnListing: jest.fn(),
  assertWithinLimits: jest.fn(),
}));
// eslint-disable-next-line @typescript-eslint/no-require-imports
const rules = require('../../stories/stories.rules') as {
  assertCanPublish: jest.Mock;
  assertOwnListing: jest.Mock;
  assertWithinLimits: jest.Mock;
};

const NOW = new Date('2026-12-20T16:00:30.000Z');
const AT = new Date('2026-12-20T16:00:00.000Z');
const claim = { storyId: 'st1', revision: 0, attempts: 1 };

const due = (over: Record<string, unknown> = {}, options: object = {}) => ({
  id: 'st1',
  identityId: 'biz',
  status: 'SCHEDULED',
  publishAt: AT,
  caption: 'عرض الليلة',
  mediaKey: 'stories/biz/st1/media.jpg',
  posterKey: null,
  mediaBucket: null,
  mediaRegion: null,
  identity: {
    userId: 'biz-user',
    user: { isDisabled: false, isBlocked: false },
  },
  schedule: { options, revision: 0, attempts: 1 },
  ...over,
});

function setup() {
  const tx = {
    $executeRaw: jest.fn(),
    storySchedule: { findUnique: jest.fn().mockResolvedValue({ revision: 0 }) },
    story: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    storyPoll: { create: jest.fn() },
    storyPriceDrop: { create: jest.fn() },
    storyInvestment: { create: jest.fn() },
    storyTour: { create: jest.fn() },
    storyAudienceMember: { createMany: jest.fn() },
  };
  const prisma = {
    $transaction: jest.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
    $queryRaw: jest.fn().mockResolvedValue([]),
    story: {
      findUnique: jest.fn().mockResolvedValue(due()),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    storySchedule: { update: jest.fn() },
    property: {
      findUnique: jest.fn().mockResolvedValue({ status: 'ACTIVE' }),
      findFirst: jest.fn().mockResolvedValue({ id: 'p1' }),
    },
    session: { findMany: jest.fn().mockResolvedValue([{ pushToken: 'tok' }]) },
  };
  const stories = { deleteMediaNow: jest.fn() };
  const media = { keysOf: jest.fn((s: { mediaKey: string }) => [s.mediaKey]) };
  const flags = { isEnabled: jest.fn().mockResolvedValue(true) };
  const notifications = { create: jest.fn() };
  const push = { sendToTokens: jest.fn() };
  const service = new StorySchedulerService(
    prisma as unknown as PrismaService,
    stories as unknown as StoriesService,
    media as unknown as StoriesMediaService,
    flags as unknown as FeatureFlagsService,
    notifications as unknown as NotificationsService,
    push as unknown as PushService,
  );
  return { tx, prisma, stories, flags, notifications, push, service };
}

beforeEach(() => {
  jest.restoreAllMocks();
  rules.assertCanPublish.mockReset().mockResolvedValue(undefined);
  rules.assertOwnListing.mockReset().mockResolvedValue(undefined);
  rules.assertWithinLimits.mockReset().mockResolvedValue(undefined);
});

describe('StorySchedulerService.publishOne (F3)', () => {
  it('publishes under the profile lock, only from SCHEDULED, with its options', async () => {
    const { tx, prisma, notifications, service } = setup();
    prisma.story.findUnique.mockResolvedValue(
      due(
        {},
        {
          propertyId: 'p1',
          listingActive: true,
          poll: { question: 'أي؟', options: ['أ', 'ب'], showResults: false },
          questionsEnabled: true,
        },
      ),
    );
    await expect(service.publishOne(claim, NOW)).resolves.toBe('published');

    expect(tx.$executeRaw).toHaveBeenCalled(); // pg_advisory_xact_lock
    expect(rules.assertWithinLimits).toHaveBeenCalledWith(tx, 'biz', NOW);
    expect(tx.story.updateMany).toHaveBeenCalledWith({
      where: { status: 'SCHEDULED', id: 'st1' },
      data: expect.objectContaining({
        status: 'ACTIVE',
        publishedAt: NOW,
        expiresAt: new Date(NOW.getTime() + 24 * 3600_000),
        caption: 'عرض الليلة',
        propertyId: 'p1',
        questionsEnabled: true,
      }) as unknown,
    });
    expect(tx.storyPoll.create).toHaveBeenCalledWith({
      data: {
        storyId: 'st1',
        question: 'أي؟',
        options: ['أ', 'ب'],
        showResults: false,
      },
    });
    expect(prisma.storySchedule.update).toHaveBeenCalledWith({
      where: { storyId: 'st1' },
      data: { claimedUntil: null },
    });
    // Like a story published now: nobody is notified
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it('writes the investment figures it was scheduled with (B8)', async () => {
    const { tx, prisma, service } = setup();
    prisma.story.findUnique.mockResolvedValue(
      due(
        {},
        {
          propertyId: 'p1',
          listingActive: true,
          investment: { annualRent: 6000 },
        },
      ),
    );
    await expect(service.publishOne(claim, NOW)).resolves.toBe('published');
    expect(prisma.property.findFirst).toHaveBeenCalledWith({
      where: { id: 'p1', identityId: 'biz', status: 'ACTIVE', type: 'SALE' },
      select: { id: true },
    });
    expect(tx.storyInvestment.create).toHaveBeenCalledWith({
      data: { storyId: 'st1', annualRent: 6000 },
    });
  });

  it('writes the tour it was scheduled with (B4)', async () => {
    const { tx, prisma, service } = setup();
    const tour = [
      { atMs: 0, label: 'المدخل' },
      { atMs: 5000, label: 'الصالة' },
    ];
    prisma.story.findUnique.mockResolvedValue(due({}, { tour }));
    await expect(service.publishOne(claim, NOW)).resolves.toBe('published');
    expect(tx.storyTour.create).toHaveBeenCalledWith({
      data: { storyId: 'st1', chapters: tour },
    });
  });

  it('works out the audience at publish, not when it was scheduled', async () => {
    const { tx, prisma, service } = setup();
    const choice = { mode: 'ALL_CLIENTS' as const };
    prisma.story.findUnique.mockResolvedValue(due({}, { audience: choice }));
    const resolve = jest
      .spyOn(audienceResolver, 'resolveStoryAudience')
      .mockResolvedValue({
        audience: 'ALL_CLIENTS',
        spec: { mode: 'ALL_CLIENTS', clientIds: [], listIds: [] },
        members: [
          { viewerIdentityId: 'v1', reason: 'all' },
          { viewerIdentityId: 'v-new', reason: 'all' },
        ],
      } as never);
    await service.publishOne(claim, NOW);
    expect(resolve).toHaveBeenCalledWith(prisma, 'biz', choice);
    expect(tx.storyAudienceMember.createMany).toHaveBeenCalledWith({
      data: [
        { storyId: 'st1', viewerIdentityId: 'v1', reason: 'all' },
        { storyId: 'st1', viewerIdentityId: 'v-new', reason: 'all' },
      ],
      skipDuplicates: true,
    });
    expect(
      callArg<{ data: Record<string, unknown> }>(tx.story.updateMany).data,
    ).toMatchObject({
      audience: 'ALL_CLIENTS',
    });
  });

  it.each([
    ['cancelled', due({ status: 'DELETED' })],
    ['already published', due({ status: 'ACTIVE' })],
    ['moved later', due({ publishAt: new Date(NOW.getTime() + 3600_000) })],
    [
      'moved (another revision)',
      due({ schedule: { options: {}, revision: 1, attempts: 1 } }),
    ],
    ['gone', null],
  ])('%s: skipped, nothing written', async (_, row) => {
    const { tx, prisma, service } = setup();
    prisma.story.findUnique.mockResolvedValue(row);
    await expect(service.publishOne(claim, NOW)).resolves.toBe('skipped');
    expect(tx.story.updateMany).not.toHaveBeenCalled();
    expect(prisma.story.updateMany).not.toHaveBeenCalled();
  });

  it('moved while it ran (revision changed under the lock): nothing published', async () => {
    const { tx, service } = setup();
    tx.storySchedule.findUnique.mockResolvedValue({ revision: 1 });
    await expect(service.publishOne(claim, NOW)).resolves.toBe('skipped');
    expect(tx.story.updateMany).not.toHaveBeenCalled();
  });

  it('lost the race (no longer SCHEDULED at the final change): skipped', async () => {
    const { tx, prisma, service } = setup();
    tx.story.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.publishOne(claim, NOW)).resolves.toBe('skipped');
    expect(tx.storyPoll.create).not.toHaveBeenCalled();
    expect(prisma.story.updateMany).not.toHaveBeenCalled();
  });

  describe('failures: FAILED with why, files deleted, the author told', () => {
    const cases: [
      string,
      (s: ReturnType<typeof setup>) => void,
      string,
      object | null,
    ][] = [
      [
        'late by more than 6 hours',
        (s) =>
          s.prisma.story.findUnique.mockResolvedValue(
            due({ publishAt: new Date(NOW.getTime() - 7 * 3600_000) }),
          ),
        'late',
        null,
      ],
      [
        'flag off for the business',
        (s) => s.flags.isEnabled.mockResolvedValue(false),
        'unavailable',
        null,
      ],
      [
        'subscription lapsed',
        () =>
          rules.assertCanPublish.mockRejectedValue(
            new ForbiddenException({ code: 'SUBSCRIPTION_REQUIRED' }),
          ),
        'subscription',
        null,
      ],
      [
        'no longer approved',
        () =>
          rules.assertCanPublish.mockRejectedValue(
            new ForbiddenException('قيد المراجعة'),
          ),
        'approval',
        null,
      ],
      [
        'ad deleted or no longer its own',
        () =>
          rules.assertOwnListing.mockRejectedValue(new BadRequestException()),
        'listing',
        { propertyId: 'p1', listingActive: true },
      ],
      [
        'ad closed with a deal after scheduling (it was live then)',
        (s) =>
          s.prisma.property.findUnique.mockResolvedValue({ status: 'CLOSED' }),
        'listing',
        { propertyId: 'p1', listingActive: true },
      ],
      [
        'price drop gone',
        () =>
          jest
            .spyOn(priceDropRules, 'requirePriceDrop')
            .mockRejectedValue(new ConflictException()),
        'priceDrop',
        { propertyId: 'p1', listingActive: true, priceDrop: true },
      ],
      [
        'ad no longer a live sale ad (B8 «فرصة استثمارية»)',
        (s) => s.prisma.property.findFirst.mockResolvedValue(null),
        'investment',
        {
          propertyId: 'p1',
          listingActive: true,
          investment: { annualRent: 6000 },
        },
      ],
      [
        'audience now empty',
        () =>
          jest
            .spyOn(audienceResolver, 'resolveStoryAudience')
            .mockRejectedValue(new BadRequestException('empty')),
        'audience',
        { audience: { mode: 'ALL_CLIENTS' } },
      ],
      [
        'limits reached at publish time',
        () =>
          rules.assertWithinLimits.mockRejectedValue(
            new HttpException('limit', HttpStatus.TOO_MANY_REQUESTS),
          ),
        'limit',
        null,
      ],
    ];

    it.each(cases)('%s', async (_, arrange, reason, options) => {
      const s = setup();
      if (options)
        s.prisma.story.findUnique.mockResolvedValue(due({}, options));
      arrange(s);
      await expect(s.service.publishOne(claim, NOW)).resolves.toBe('failed');
      expect(s.tx.story.updateMany).not.toHaveBeenCalled();
      expect(s.prisma.story.updateMany).toHaveBeenCalledWith({
        where: { id: 'st1', status: 'SCHEDULED' },
        data: {
          status: 'FAILED',
          failureReason: `schedule:${reason}`,
          expiresAt: new Date(NOW.getTime() + 24 * 3600_000),
        },
      });
      expect(s.stories.deleteMediaNow).toHaveBeenCalledWith(
        'st1',
        ['stories/biz/st1/media.jpg'],
        expect.anything(),
        NOW,
      );
      expect(s.notifications.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'biz-user',
          identityId: 'biz',
          type: 'STORY_SCHEDULE_FAILED',
          title: 'تعذر نشر قصتك المجدولة',
          data: { route: SCHEDULE_FAILED_ROUTE, storyId: 'st1', reason },
        }),
      );
      expect(s.push.sendToTokens).toHaveBeenCalledWith(
        ['tok'],
        expect.objectContaining({
          data: expect.objectContaining({ identityId: 'biz' }) as unknown,
        }),
      );
    });

    it('a suspended account fails without a notice', async () => {
      const s = setup();
      s.prisma.story.findUnique.mockResolvedValue(
        due({
          identity: {
            userId: 'biz-user',
            user: { isDisabled: true, isBlocked: false },
          },
        }),
      );
      await expect(s.service.publishOne(claim, NOW)).resolves.toBe('failed');
      expect(
        callArg<{ data: Record<string, unknown> }>(s.prisma.story.updateMany)
          .data.failureReason,
      ).toBe('schedule:account');
      expect(s.notifications.create).not.toHaveBeenCalled();
    });

    it('cancelled just before failing: nothing recorded, nobody told', async () => {
      const s = setup();
      s.flags.isEnabled.mockResolvedValue(false);
      s.prisma.story.updateMany.mockResolvedValue({ count: 0 });
      await expect(s.service.publishOne(claim, NOW)).resolves.toBe('skipped');
      expect(s.notifications.create).not.toHaveBeenCalled();
      expect(s.stories.deleteMediaNow).not.toHaveBeenCalled();
    });
  });

  it('an unexpected error is retried (lease runs out), and fails after 5 attempts', async () => {
    const s = setup();
    (s.prisma.$transaction as jest.Mock).mockRejectedValue(
      new Error('db away'),
    );
    await expect(s.service.publishOne(claim, NOW)).resolves.toBe('retry');
    expect(s.prisma.story.updateMany).not.toHaveBeenCalled();
    await expect(
      s.service.publishOne({ ...claim, attempts: 5 }, NOW),
    ).resolves.toBe('failed');
    expect(
      callArg<{ data: Record<string, unknown> }>(s.prisma.story.updateMany).data
        .failureReason,
    ).toBe('schedule:error');
  });
});

describe('StorySchedulerService.tick (F3)', () => {
  it('claims due stories and publishes each; stops when a batch is short', async () => {
    const s = setup();
    s.prisma.$queryRaw.mockResolvedValueOnce([claim]);
    const result = await s.service.tick(NOW);
    expect(result).toEqual({
      claimed: 1,
      published: 1,
      failed: 0,
      skipped: 0,
      retry: 0,
    });
    expect(s.prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('nothing due: one cheap query, nothing else', async () => {
    const s = setup();
    await expect(s.service.tick(NOW)).resolves.toMatchObject({ claimed: 0 });
    expect(s.prisma.story.findUnique).not.toHaveBeenCalled();
  });

  it('the claim is one conditional UPDATE that skips rows another instance holds', async () => {
    const s = setup();
    await s.service.claim(NOW);
    const sql = callArg<string[]>(s.prisma.$queryRaw).join('?');
    expect(sql).toContain('UPDATE "StorySchedule"');
    expect(sql).toContain("s.status = 'SCHEDULED'");
    expect(sql).toContain('FOR UPDATE OF due SKIP LOCKED');
    expect(sql).toContain('"claimedUntil" IS NULL OR');
  });
});
