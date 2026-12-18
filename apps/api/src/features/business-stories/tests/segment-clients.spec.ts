import type { PrismaClient } from '@prisma/client';

import {
  loadSegmentClients,
  segmentClientIds,
} from '../segments/segment-clients';

const BIZ = 'biz';
const EVENT_AT = new Date('2026-12-17T10:00:00.000Z');

function setup() {
  const db = {
    companyClient: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'c1',
          status: 'ACTIVE',
          clientIdentityId: 'p1',
          preference: {
            intent: 'RENT',
            categories: ['APARTMENT'],
            governorateIds: ['hawally'],
            budgetMin: null,
            budgetMax: 500,
            bedsMin: 2,
          },
          listMemberships: [{ listId: 'l1' }],
        },
        {
          id: 'c2',
          status: 'EXTERNAL',
          clientIdentityId: null,
          preference: null,
          listMemberships: [],
        },
      ]),
    },
    clientList: { findMany: jest.fn().mockResolvedValue([{ id: 'l1' }]) },
    preferenceShare: {
      findMany: jest.fn().mockResolvedValue([{ customerIdentityId: 'p1' }]),
    },
    lead: {
      findMany: jest
        .fn()
        .mockResolvedValue([{ customerIdentityId: 'p1', status: 'QUALIFIED' }]),
    },
    storyEvent: {
      groupBy: jest
        .fn()
        .mockResolvedValue([
          { actorIdentityId: 'p1', _max: { createdAt: EVENT_AT } },
        ]),
    },
    alert: {
      findMany: jest.fn().mockResolvedValue([
        {
          identityId: 'p1',
          operationType: 'SALE',
          categoryId: 'villa',
          governorateId: 'farwaniya',
          price: 300000,
          rentValue: null,
          rooms: 4,
        },
      ]),
    },
  };
  return { db, client: db as unknown as PrismaClient };
}

describe('loadSegmentClients (A2)', () => {
  it('reads only its own book, and shared searches only while shared', async () => {
    const { db, client } = setup();
    await loadSegmentClients(client, BIZ);
    expect(db.companyClient.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { companyIdentityId: BIZ } }),
    );
    expect(db.preferenceShare.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { businessIdentityId: BIZ, revokedAt: null },
      }),
    );
    expect(db.alert.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          identityId: { in: ['p1'] },
          type: 'PROPERTIES',
          isActive: true,
        },
      }),
    );
    expect(db.lead.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { businessIdentityId: BIZ } }),
    );
  });

  it('recorded and shared become sources; lists, leads and activity per client', async () => {
    const { client } = setup();
    const { clients, listIds } = await loadSegmentClients(client, BIZ);
    expect(listIds).toEqual(new Set(['l1']));
    expect(clients[0]).toEqual({
      clientId: 'c1',
      status: 'ACTIVE',
      listIds: new Set(['l1']),
      sources: [
        {
          intent: 'RENT',
          categories: ['APARTMENT'],
          governorateIds: ['hawally'],
          budgetMin: null,
          budgetMax: 500,
          rooms: 2,
        },
        {
          intent: 'SALE',
          categories: ['VILLA'],
          governorateIds: ['farwaniya'],
          budgetMin: null,
          budgetMax: 300000,
          rooms: 4,
        },
      ],
      leadStatuses: new Set(['QUALIFIED']),
      lastEventAt: EVENT_AT,
    });
    expect(clients[1]).toMatchObject({ clientId: 'c2', sources: [] });
  });

  it('nobody sharing: no alerts are read', async () => {
    const { db, client } = setup();
    db.preferenceShare.findMany.mockResolvedValue([]);
    await loadSegmentClients(client, BIZ);
    expect(db.alert.findMany).not.toHaveBeenCalled();
  });
});

describe('segmentClientIds (A2)', () => {
  it('each rules set takes in its clients, the book read once', async () => {
    const { db, client } = setup();
    await expect(
      segmentClientIds(client, BIZ, [
        { op: 'ALL', conditions: [{ field: 'intent', value: 'SALE' }] },
        { op: 'ALL', conditions: [{ field: 'status', values: ['EXTERNAL'] }] },
        { op: 'ALL', conditions: [{ field: 'list', listIds: ['deleted'] }] },
      ]),
    ).resolves.toEqual([['c1'], ['c2'], []]);
    expect(db.companyClient.findMany).toHaveBeenCalledTimes(1);
  });

  it('no rules: nothing read', async () => {
    const { db, client } = setup();
    await expect(segmentClientIds(client, BIZ, [])).resolves.toEqual([]);
    expect(db.companyClient.findMany).not.toHaveBeenCalled();
  });
});
