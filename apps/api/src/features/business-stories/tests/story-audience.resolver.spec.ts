import { BadRequestException } from '@nestjs/common';
import type { PrismaClient } from '@prisma/client';

import {
  AUDIENCE_TEXT,
  computeStoryAudience,
  resolveStoryAudience,
} from '../audience/story-audience.resolver';

const BIZ = 'biz-ident';
const C1 = '11111111-1111-4111-8111-111111111111';
const C2 = '22222222-2222-4222-8222-222222222222';
const L1 = '33333333-3333-4333-8333-333333333333';

function setup() {
  const db = {
    identity: {
      findUniqueOrThrow: jest.fn().mockResolvedValue({ userId: 'biz-user' }),
    },
    companyClient: { count: jest.fn(), findMany: jest.fn() },
    clientList: { count: jest.fn() },
  };
  return { db, client: db as unknown as PrismaClient };
}

type FindManyArgs = {
  where: Record<string, unknown>;
  select: Record<string, unknown>;
};

/** The where/select of the n-th client-book query. */
const findManyArgs = (db: ReturnType<typeof setup>['db'], n: number) =>
  (db.companyClient.findMany.mock.calls as unknown as [FindManyArgs][])[n][0];

describe('resolveStoryAudience (A1)', () => {
  it('everyone: nothing to resolve', async () => {
    const { db, client } = setup();
    await expect(
      resolveStoryAudience(client, BIZ, { mode: 'EVERYONE' }),
    ).resolves.toBeNull();
    expect(db.companyClient.findMany).not.toHaveBeenCalled();
  });

  it('all clients: every app persona in the own book, active, not blocked, not the own account', async () => {
    const { db, client } = setup();
    db.companyClient.findMany.mockResolvedValue([
      { id: C1, clientIdentityId: 'p1', listMemberships: undefined },
      { id: C2, clientIdentityId: 'p2', listMemberships: undefined },
    ]);
    const result = await resolveStoryAudience(client, BIZ, {
      mode: 'ALL_CLIENTS',
    });

    const args = findManyArgs(db, 0);
    expect(args.where).toEqual({
      companyIdentityId: BIZ,
      clientIdentity: {
        user: {
          id: { not: 'biz-user' },
          isDisabled: false,
          isBlocked: false,
          blocksMade: { none: { blockedUserId: 'biz-user' } },
          blocksReceived: { none: { blockerUserId: 'biz-user' } },
        },
      },
    });
    expect(result).toEqual({
      audience: 'ALL_CLIENTS',
      spec: { mode: 'ALL_CLIENTS', clientIds: [], listIds: [] },
      excludedCount: 0,
      members: [
        { viewerIdentityId: 'p1', reason: 'all' },
        { viewerIdentityId: 'p2', reason: 'all' },
      ],
    });
  });

  it('selected: chosen clients plus list members, once each, with why', async () => {
    const { db, client } = setup();
    db.companyClient.count.mockResolvedValue(1);
    db.clientList.count.mockResolvedValue(1);
    db.companyClient.findMany.mockResolvedValue([
      { id: C1, clientIdentityId: 'p1', listMemberships: [{ listId: L1 }] },
      { id: C2, clientIdentityId: 'p2', listMemberships: [{ listId: L1 }] },
      // The same persona twice in the book: one member
      { id: 'c3', clientIdentityId: 'p2', listMemberships: [{ listId: L1 }] },
    ]);
    const result = await resolveStoryAudience(client, BIZ, {
      mode: 'SELECTED',
      clientIds: [C1, C1],
      listIds: [L1],
    });

    // Ownership: the ids are counted within this business only
    expect(db.companyClient.count).toHaveBeenCalledWith({
      where: { id: { in: [C1] }, companyIdentityId: BIZ },
    });
    expect(db.clientList.count).toHaveBeenCalledWith({
      where: { id: { in: [L1] }, businessIdentityId: BIZ },
    });
    const args = findManyArgs(db, 0);
    expect(args.where.OR).toEqual([
      { id: { in: [C1] } },
      { listMemberships: { some: { listId: { in: [L1] } } } },
    ]);
    expect(result?.members).toEqual([
      { viewerIdentityId: 'p1', reason: 'client' },
      { viewerIdentityId: 'p2', reason: `list:${L1}` },
    ]);
    expect(result?.spec).toEqual({
      mode: 'SELECTED',
      clientIds: [C1],
      listIds: [L1],
    });
  });

  it("another business's client or list is refused", async () => {
    const { db, client } = setup();
    db.companyClient.count.mockResolvedValue(0);
    await expect(
      resolveStoryAudience(client, BIZ, { mode: 'SELECTED', clientIds: [C1] }),
    ).rejects.toThrow(AUDIENCE_TEXT.clientNotFound);

    db.companyClient.count.mockResolvedValue(0);
    db.clientList.count.mockResolvedValue(0);
    await expect(
      resolveStoryAudience(client, BIZ, { mode: 'SELECTED', listIds: [L1] }),
    ).rejects.toThrow(AUDIENCE_TEXT.listNotFound);
    expect(db.companyClient.findMany).not.toHaveBeenCalled();
  });

  it('selected with nothing chosen is refused', async () => {
    const { client } = setup();
    await expect(
      resolveStoryAudience(client, BIZ, { mode: 'SELECTED' }),
    ).rejects.toThrow(AUDIENCE_TEXT.nothingChosen);
  });

  it('nobody with the app in it: refused', async () => {
    const { db, client } = setup();
    db.companyClient.findMany.mockResolvedValue([
      // Outside the app: can't see stories
      { id: C1, clientIdentityId: null, listMemberships: undefined },
    ]);
    const attempt = resolveStoryAudience(client, BIZ, { mode: 'ALL_CLIENTS' });
    await expect(attempt).rejects.toThrow(BadRequestException);
    await expect(
      resolveStoryAudience(client, BIZ, { mode: 'ALL_CLIENTS' }),
    ).rejects.toThrow(AUDIENCE_TEXT.empty);
  });
});

describe('resolveStoryAudience: exclusions (A4)', () => {
  const L2 = '44444444-4444-4444-8444-444444444444';

  it('taken out last: an excluded client in an included list is left out', async () => {
    const { db, client } = setup();
    db.companyClient.count.mockResolvedValue(1);
    db.clientList.count.mockResolvedValue(1);
    db.companyClient.findMany
      .mockResolvedValueOnce([
        { id: C1, clientIdentityId: 'p1', listMemberships: [{ listId: L1 }] },
        { id: C2, clientIdentityId: 'p2', listMemberships: [{ listId: L1 }] },
      ])
      // Chosen clients outside the app: none
      .mockResolvedValueOnce([])
      // Who the exclusions cover
      .mockResolvedValueOnce([{ clientIdentityId: 'p2' }]);
    const result = await resolveStoryAudience(client, BIZ, {
      mode: 'SELECTED',
      listIds: [L1],
      exclude: { clientIds: [C2] },
    });

    expect(result?.members).toEqual([
      { viewerIdentityId: 'p1', reason: `list:${L1}` },
    ]);
    expect(result?.excludedCount).toBe(1);
    expect(result?.spec.exclude).toEqual({ clientIds: [C2], listIds: [] });
    const args = findManyArgs(db, 2);
    expect(args.where).toEqual({
      companyIdentityId: BIZ,
      clientIdentityId: { not: null },
      OR: [{ id: { in: [C2] } }],
    });
  });

  it('all clients except a list: its members are out, even if chosen too', async () => {
    const { db, client } = setup();
    db.clientList.count.mockResolvedValue(1);
    db.companyClient.findMany
      .mockResolvedValueOnce([
        { id: C1, clientIdentityId: 'p1' },
        { id: C2, clientIdentityId: 'p2' },
      ])
      // Chosen clients outside the app: none
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { clientIdentityId: 'p1' },
        { clientIdentityId: 'gone' },
      ]);
    const result = await resolveStoryAudience(client, BIZ, {
      mode: 'ALL_CLIENTS',
      exclude: { listIds: [L2] },
    });
    expect(result?.members).toEqual([
      { viewerIdentityId: 'p2', reason: 'all' },
    ]);
    // Only people who were in the audience count as excluded
    expect(result?.excludedCount).toBe(1);
    const args = findManyArgs(db, 2);
    expect(args.where.OR).toEqual([
      { listMemberships: { some: { listId: { in: [L2] } } } },
    ]);
  });

  it("excluding another business's list or client is refused, like including it", async () => {
    const { db, client } = setup();
    db.clientList.count.mockResolvedValue(0);
    await expect(
      resolveStoryAudience(client, BIZ, {
        mode: 'ALL_CLIENTS',
        exclude: { listIds: [L2] },
      }),
    ).rejects.toThrow(AUDIENCE_TEXT.listNotFound);
    db.companyClient.count.mockResolvedValue(0);
    await expect(
      resolveStoryAudience(client, BIZ, {
        mode: 'ALL_CLIENTS',
        exclude: { clientIds: [C1] },
      }),
    ).rejects.toThrow(AUDIENCE_TEXT.clientNotFound);
    expect(db.companyClient.findMany).not.toHaveBeenCalled();
  });

  it('ownership is checked once for included and excluded ids together', async () => {
    const { db, client } = setup();
    db.companyClient.count.mockResolvedValue(2);
    db.companyClient.findMany
      .mockResolvedValueOnce([
        { id: C1, clientIdentityId: 'p1', listMemberships: [] },
      ])
      // Chosen clients outside the app: none
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    await resolveStoryAudience(client, BIZ, {
      mode: 'SELECTED',
      clientIds: [C1],
      exclude: { clientIds: [C2, C1] },
    }).catch(() => undefined);
    expect(db.companyClient.count).toHaveBeenCalledWith({
      where: { id: { in: [C1, C2] }, companyIdentityId: BIZ },
    });
  });

  it('excluding everyone: the empty-audience refusal', async () => {
    const { db, client } = setup();
    db.companyClient.count.mockResolvedValue(1);
    db.companyClient.findMany
      .mockResolvedValueOnce([
        { id: C1, clientIdentityId: 'p1', listMemberships: [] },
      ])
      // Chosen clients outside the app: none
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ clientIdentityId: 'p1' }]);
    await expect(
      resolveStoryAudience(client, BIZ, {
        mode: 'SELECTED',
        clientIds: [C1],
        exclude: { clientIds: [C1] },
      }),
    ).rejects.toThrow(AUDIENCE_TEXT.empty);
  });
});

describe('computeStoryAudience: what the preview shows (A5)', () => {
  it('reports chosen clients outside the app, minus the excluded ones', async () => {
    const { db, client } = setup();
    db.companyClient.count.mockResolvedValue(1);
    db.clientList.count.mockResolvedValue(1);
    db.companyClient.findMany
      .mockResolvedValueOnce([
        { id: C1, clientIdentityId: 'p1', listMemberships: [] },
      ])
      .mockResolvedValueOnce([{ id: 'ext-1' }])
      .mockResolvedValueOnce([]);
    const result = await computeStoryAudience(client, BIZ, {
      mode: 'SELECTED',
      clientIds: [C1],
      exclude: { listIds: [L1] },
    });
    expect(result?.externalClientIds).toEqual(['ext-1']);
    expect(findManyArgs(db, 1).where).toEqual({
      companyIdentityId: BIZ,
      clientIdentityId: null,
      AND: [
        { OR: [{ id: { in: [C1] } }] },
        {
          NOT: {
            OR: [{ listMemberships: { some: { listId: { in: [L1] } } } }],
          },
        },
      ],
    });
  });

  it('an empty audience is not an error here (publish refuses it)', async () => {
    const { db, client } = setup();
    db.companyClient.findMany.mockResolvedValue([]);
    await expect(
      computeStoryAudience(client, BIZ, { mode: 'ALL_CLIENTS' }),
    ).resolves.toMatchObject({ members: [], externalClientIds: [] });
  });

  it('preview and publish agree: the same people, the same reasons', async () => {
    const rows = [
      { id: C1, clientIdentityId: 'p1', listMemberships: [] },
      { id: C2, clientIdentityId: 'p2', listMemberships: [{ listId: L1 }] },
    ];
    const choice = {
      mode: 'SELECTED' as const,
      clientIds: [C1],
      listIds: [L1],
    };
    const a = setup();
    a.db.companyClient.count.mockResolvedValue(1);
    a.db.clientList.count.mockResolvedValue(1);
    a.db.companyClient.findMany
      .mockResolvedValueOnce(rows)
      .mockResolvedValueOnce([]);
    const preview = await computeStoryAudience(a.client, BIZ, choice);
    const b = setup();
    b.db.companyClient.count.mockResolvedValue(1);
    b.db.clientList.count.mockResolvedValue(1);
    b.db.companyClient.findMany
      .mockResolvedValueOnce(rows)
      .mockResolvedValueOnce([]);
    const published = await resolveStoryAudience(b.client, BIZ, choice);
    expect(
      preview?.members.map(({ viewerIdentityId, reason }) => ({
        viewerIdentityId,
        reason,
      })),
    ).toEqual(published?.members);
  });
});
