import { BadRequestException } from '@nestjs/common';
import type { PrismaClient } from '@prisma/client';

import { computeStoryAudience } from '../audience/story-audience.resolver';
import * as loader from '../segments/segment-clients';

const BIZ = 'biz-ident';
const C1 = '11111111-1111-4111-8111-111111111111';
const S1 = '44444444-4444-4444-8444-444444444444';
const S2 = '55555555-5555-4555-8555-555555555555';
const RULES = { op: 'ALL', conditions: [{ field: 'intent', value: 'SALE' }] };

function setup() {
  const db = {
    identity: {
      findUniqueOrThrow: jest.fn().mockResolvedValue({ userId: 'biz-user' }),
    },
    companyClient: {
      count: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
    },
    clientList: { count: jest.fn() },
    audienceSegment: {
      findMany: jest.fn().mockResolvedValue([
        { id: S1, rules: RULES },
        { id: S2, rules: RULES },
      ]),
    },
  };
  return { db, client: db as unknown as PrismaClient };
}

describe('computeStoryAudience with segments (A2)', () => {
  let ids: jest.SpyInstance;
  beforeEach(() => {
    ids = jest.spyOn(loader, 'segmentClientIds').mockResolvedValue([
      ['c-a', 'c-b'],
      ['c-b', 'c-c'],
    ]);
  });
  afterEach(() => ids.mockRestore());

  it('a segment alone is a choice; its clients join, each with its first segment', async () => {
    const { db, client } = setup();
    db.companyClient.findMany.mockResolvedValueOnce([
      { id: 'c-a', clientIdentityId: 'pa' },
      { id: 'c-b', clientIdentityId: 'pb' },
      { id: 'c-c', clientIdentityId: 'pc' },
    ]);
    const result = await computeStoryAudience(client, BIZ, {
      mode: 'SELECTED',
      segmentIds: [S1, S2],
    });
    expect(db.audienceSegment.findMany).toHaveBeenCalledWith({
      where: { id: { in: [S1, S2] }, businessIdentityId: BIZ },
      select: { id: true, rules: true },
    });
    const where = (
      db.companyClient.findMany.mock.calls[0] as [{ where: { OR: unknown[] } }]
    )[0].where;
    expect(where.OR).toEqual([{ id: { in: ['c-a', 'c-b', 'c-c'] } }]);
    expect(result?.members.map((m) => m.reason)).toEqual([
      `segment:${S1}`,
      `segment:${S1}`,
      `segment:${S2}`,
    ]);
    expect(result?.spec).toEqual({
      mode: 'SELECTED',
      clientIds: [],
      listIds: [],
      segmentIds: [S1, S2],
    });
  });

  it('a client chosen by name keeps «client» as why', async () => {
    const { db, client } = setup();
    db.companyClient.count.mockResolvedValue(1);
    db.companyClient.findMany.mockResolvedValueOnce([
      { id: C1, clientIdentityId: 'p1' },
    ]);
    ids.mockResolvedValue([[C1], []]);
    const result = await computeStoryAudience(client, BIZ, {
      mode: 'SELECTED',
      clientIds: [C1],
      segmentIds: [S1, S2],
    });
    expect(result?.members[0].reason).toBe('client');
  });

  it("another business's segment is refused", async () => {
    const { db, client } = setup();
    db.audienceSegment.findMany.mockResolvedValue([{ id: S1, rules: RULES }]);
    await expect(
      computeStoryAudience(client, BIZ, {
        mode: 'SELECTED',
        segmentIds: [S1, S2],
      }),
    ).rejects.toThrow(new BadRequestException('شريحة غير موجودة'));
    expect(ids).not.toHaveBeenCalled();
  });

  it('a segment matching nobody brings nobody in', async () => {
    const { db, client } = setup();
    ids.mockResolvedValue([[], []]);
    await computeStoryAudience(client, BIZ, {
      mode: 'SELECTED',
      segmentIds: [S1, S2],
    });
    const where = (
      db.companyClient.findMany.mock.calls[0] as [{ where: { OR: unknown[] } }]
    )[0].where;
    expect(where.OR).toEqual([]);
  });
});
