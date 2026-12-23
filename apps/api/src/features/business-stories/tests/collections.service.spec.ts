import { BadRequestException, NotFoundException } from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { StoriesService } from '../../stories/stories.service';
import { callArg } from '../../stories/tests/test-utils';
import { CollectionsService } from '../collections/collections.service';

jest.mock('../../stories/stories.rules', () => ({
  ...jest.requireActual<Record<string, unknown>>('../../stories/stories.rules'),
  assertCanPublish: jest.fn(),
  assertOwnListing: jest.fn(),
  assertWithinLimits: jest.fn(),
}));
jest.mock('../../identities/persona-rules', () => ({
  lockKeys: jest.fn(),
}));
// eslint-disable-next-line @typescript-eslint/no-require-imports
const rules = require('../../stories/stories.rules') as {
  assertCanPublish: jest.Mock;
  assertOwnListing: jest.Mock;
  assertWithinLimits: jest.Mock;
};

const NOW = new Date('2026-12-23T10:00:00.000Z');
const LATER = new Date(NOW.getTime() + 3600_000);
const S1 = '11111111-1111-4111-8111-111111111111';
const S2 = '22222222-2222-4222-8222-222222222222';
const P1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const P2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const COL = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const pending = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  identityId: 'biz',
  status: 'PENDING',
  mediaType: 'IMAGE',
  mediaKey: `stories/biz/${id}.jpg`,
  mediaBucket: null,
  mediaRegion: null,
  posterKey: null,
  posterSizeBytes: null,
  mediaContentType: 'image/jpeg',
  mediaSizeBytes: 1000,
  expiresAt: LATER,
  failureReason: null,
  ...over,
});

const body = (over: Record<string, unknown> = {}) => ({
  title: 'شقق البحر',
  items: [
    { storyId: S1, propertyId: P1, caption: 'الأولى' },
    { storyId: S2, propertyId: P2 },
  ],
  ...over,
});

function setup() {
  const prisma = {
    $transaction: jest.fn(),
    storyCollection: {
      findFirst: jest.fn().mockResolvedValue({ id: COL, publishedAt: null }),
      findMany: jest.fn().mockResolvedValue([]),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      deleteMany: jest.fn(),
      create: jest.fn().mockResolvedValue({ id: COL }),
    },
    story: {
      findMany: jest
        .fn()
        .mockResolvedValueOnce([pending(S1), pending(S2)])
        .mockResolvedValue([]),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    storyAudienceMember: { createMany: jest.fn() },
    campaign: { findFirst: jest.fn() },
    storyView: { groupBy: jest.fn().mockResolvedValue([]) },
    storyEvent: { groupBy: jest.fn().mockResolvedValue([]) },
  };
  prisma.$transaction.mockImplementation((fn: (tx: typeof prisma) => unknown) =>
    fn(prisma),
  );
  const stories = {
    createSlots: jest.fn(),
    verifyUploadedMedia: jest
      .fn()
      .mockResolvedValue({ width: 1080, height: 1920, durationMs: null }),
  };
  const service = new CollectionsService(
    prisma as unknown as PrismaService,
    stories as unknown as StoriesService,
  );
  return { prisma, stories, service };
}

beforeEach(() => jest.clearAllMocks());

describe('F5: uploading a collection', () => {
  it('one slot per file, tagged with a new draft; an older draft goes', async () => {
    const { prisma, stories, service } = setup();
    stories.createSlots.mockImplementation(
      async (
        _id: string,
        _items: unknown[],
        _now: Date,
        c: { create: (tx: unknown) => Promise<string> },
      ) => {
        expect(await c.create(prisma)).toBe(COL);
        return [{ storyId: S1 }, { storyId: S2 }];
      },
    );
    const items = [
      { mediaType: 'IMAGE', contentType: 'image/jpeg', sizeBytes: 10 },
      { mediaType: 'IMAGE', contentType: 'image/jpeg', sizeBytes: 20 },
    ];
    await expect(
      service.uploads('biz', { items } as never, NOW),
    ).resolves.toEqual({
      collectionId: COL,
      slots: [{ storyId: S1 }, { storyId: S2 }],
    });
    expect(stories.createSlots).toHaveBeenCalledWith(
      'biz',
      items,
      NOW,
      expect.any(Object),
    );
    expect(prisma.storyCollection.deleteMany).toHaveBeenCalledWith({
      where: { businessIdentityId: 'biz', publishedAt: null },
    });
  });
});

describe('F5: publishing a collection', () => {
  it('every check first, then all live together, in order, sharing the campaign', async () => {
    const { prisma, stories, service } = setup();
    prisma.campaign.findFirst.mockResolvedValue({
      id: 'cmp1',
      status: 'ACTIVE',
    });
    prisma.storyCollection.findMany.mockResolvedValue([
      { id: COL, title: 'شقق البحر', publishedAt: NOW, campaignId: 'cmp1' },
    ]);
    await service.publish(
      'biz',
      COL,
      body({ campaignId: '99999999-9999-4999-8999-999999999999' }),
      NOW,
    );
    // All must fit the limits, before S3 and under the lock
    expect(rules.assertWithinLimits).toHaveBeenNthCalledWith(
      1,
      prisma,
      'biz',
      NOW,
      2,
    );
    expect(rules.assertWithinLimits).toHaveBeenNthCalledWith(
      2,
      prisma,
      'biz',
      NOW,
      2,
    );
    expect(rules.assertOwnListing).toHaveBeenCalledTimes(2);
    expect(stories.verifyUploadedMedia).toHaveBeenCalledTimes(2);
    // (E3's paused-campaign catch runs after each; not counted here)
    const activations = prisma.story.updateMany.mock.calls
      .map(
        (c) =>
          (
            c as [
              { where: Record<string, unknown>; data: Record<string, unknown> },
            ]
          )[0],
      )
      .filter((a) => a.data.status === 'ACTIVE');
    expect(activations.map((a) => a.where)).toEqual([
      { status: 'PENDING', expiresAt: { gt: NOW }, collectionId: COL, id: S1 },
      { status: 'PENDING', expiresAt: { gt: NOW }, collectionId: COL, id: S2 },
    ]);
    expect(activations[0].data).toMatchObject({
      status: 'ACTIVE',
      publishedAt: NOW,
      caption: 'الأولى',
      propertyId: P1,
      campaignId: 'cmp1',
    });
    // A millisecond later: shown second
    expect(activations[1].data).toMatchObject({
      publishedAt: new Date(NOW.getTime() + 1),
      caption: null,
      propertyId: P2,
    });
    expect(prisma.storyCollection.updateMany).toHaveBeenCalledWith({
      where: { id: COL, publishedAt: null },
      data: { title: 'شقق البحر', publishedAt: NOW, campaignId: 'cmp1' },
    });
  });

  it('one changed meanwhile: none goes out (the transaction throws)', async () => {
    const { prisma, service } = setup();
    prisma.story.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    await expect(
      service.publish('biz', COL, body() as never, NOW),
    ).rejects.toThrow('تغيرت حالة القصة');
    expect(prisma.storyCollection.updateMany).not.toHaveBeenCalled();
  });

  it('a refused file stops them all before anything is activated', async () => {
    const { prisma, stories, service } = setup();
    stories.verifyUploadedMedia
      .mockResolvedValueOnce({ width: 1, height: 1, durationMs: null })
      .mockRejectedValueOnce(new BadRequestException('bad'));
    await expect(
      service.publish('biz', COL, body() as never, NOW),
    ).rejects.toThrow('bad');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('over the limits: refused before reading S3', async () => {
    const { stories, service } = setup();
    rules.assertWithinLimits.mockRejectedValueOnce(new Error('limit'));
    await expect(
      service.publish('biz', COL, body() as never, NOW),
    ).rejects.toThrow('limit');
    expect(stories.verifyUploadedMedia).not.toHaveBeenCalled();
  });

  it('a story replaced or refused since: «أعد إنشاء المجموعة»', async () => {
    const { prisma, service } = setup();
    prisma.story.findMany
      .mockReset()
      .mockResolvedValue([pending(S1), pending(S2, { status: 'FAILED' })]);
    await expect(
      service.publish('biz', COL, body() as never, NOW),
    ).rejects.toThrow('أعد إنشاء المجموعة');
  });

  it('the stories must be exactly the uploaded ones, one per listing', async () => {
    const { prisma, service } = setup();
    await expect(
      service.publish(
        'biz',
        COL,
        body({
          items: [
            { storyId: S1, propertyId: P1 },
            { storyId: S1, propertyId: P2 },
          ],
        }) as never,
        NOW,
      ),
    ).rejects.toThrow('لا تطابق');
    prisma.story.findMany.mockResolvedValue([pending(S1), pending(S2)]);
    await expect(
      service.publish(
        'biz',
        COL,
        body({
          items: [
            { storyId: S1, propertyId: P1 },
            { storyId: S2, propertyId: P1 },
          ],
        }) as never,
        NOW,
      ),
    ).rejects.toThrow('لكل إعلان قصة واحدة');
  });

  it('expired uploads: 410', async () => {
    const { prisma, service } = setup();
    prisma.story.findMany
      .mockReset()
      .mockResolvedValue([pending(S1), pending(S2, { expiresAt: NOW })]);
    await expect(
      service.publish('biz', COL, body() as never, NOW),
    ).rejects.toThrow('انتهت مهلة رفع القصة');
  });

  it("another business's collection: 404; published already: its view", async () => {
    const { prisma, service } = setup();
    prisma.storyCollection.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.publish('biz', COL, body() as never, NOW),
    ).rejects.toThrow(NotFoundException);
    prisma.storyCollection.findFirst.mockResolvedValueOnce({
      id: COL,
      publishedAt: NOW,
    });
    prisma.storyCollection.findMany.mockResolvedValue([
      { id: COL, title: 'شقق البحر', publishedAt: NOW, campaignId: null },
    ]);
    await expect(
      service.publish('biz', COL, body() as never, NOW),
    ).resolves.toMatchObject({
      id: COL,
      title: 'شقق البحر',
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('F5: the studio list', () => {
  it('combined numbers equal the sum of its stories', async () => {
    const { prisma, service } = setup();
    prisma.story.findMany.mockReset().mockResolvedValue([
      {
        id: S1,
        collectionId: COL,
        propertyId: P1,
        status: 'ACTIVE',
        publishedAt: NOW,
        expiresAt: LATER,
      },
      {
        id: S2,
        collectionId: COL,
        propertyId: P2,
        status: 'DELETED',
        publishedAt: NOW,
        expiresAt: LATER,
      },
    ]);
    prisma.storyCollection.findMany
      .mockResolvedValueOnce([{ id: COL }])
      .mockResolvedValueOnce([
        { id: COL, title: 'شقق', publishedAt: NOW, campaignId: null },
      ]);
    prisma.storyView.groupBy.mockResolvedValue([
      { storyId: S1, _count: { _all: 5 } },
      { storyId: S2, _count: { _all: 3 } },
    ]);
    prisma.storyEvent.groupBy.mockResolvedValue([
      { storyId: S1, kind: 'INTERESTED', _count: { _all: 2 } },
      { storyId: S2, kind: 'QUESTION', _count: { _all: 1 } },
      { storyId: S2, kind: 'DETAILS_REQUESTED', _count: { _all: 1 } },
      { storyId: S1, kind: 'VIEWING_REQUESTED', _count: { _all: 1 } },
    ]);
    const [view] = await service.list('biz', NOW);
    expect(view).toMatchObject({
      views: 8,
      interested: 2,
      inquiries: 2,
      viewings: 1,
    });
    expect(view.stories.map((s) => [s.id, s.state, s.views])).toEqual([
      [S1, 'LIVE', 5],
      [S2, 'DELETED', 3],
    ]);
    expect(
      callArg<{ where: object }>(prisma.storyCollection.findMany).where,
    ).toEqual({
      businessIdentityId: 'biz',
      publishedAt: { not: null },
    });
  });
});
