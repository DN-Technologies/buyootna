import { BadRequestException } from '@nestjs/common';
import type { PrismaClient } from '@prisma/client';

import {
  AUDIENCE_TEXT,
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

    const args = db.companyClient.findMany.mock.calls[0][0] as FindManyArgs;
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
    const args = db.companyClient.findMany.mock.calls[0][0] as FindManyArgs;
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
