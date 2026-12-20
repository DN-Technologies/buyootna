import type { PrismaClient } from '@prisma/client';

import { matchingClients } from '../matching/matching-clients';

const BIZ = 'biz';
const note = (over: object) => ({
  intent: 'SALE',
  categories: [],
  governorateIds: [],
  areaIds: [],
  budgetMin: null,
  budgetMax: null,
  bedsMin: null,
  ...over,
});
const day = (d: number) => new Date(Date.UTC(2026, 11, d));
const entry = (id: string, preference: object | null, added = 1) => ({
  id,
  clientIdentityId: `p-${id}`,
  createdAt: day(added),
  preference,
});
const alert = (identityId: string) => ({
  identityId,
  type: 'PROPERTIES',
  operationType: 'SALE',
  governorateId: 'hawally',
});

function setup() {
  const db = {
    property: {
      findFirst: jest.fn().mockResolvedValue({
        status: 'ACTIVE',
        type: 'SALE',
        category: 'APARTMENT',
        governorateId: 'hawally',
        areaId: null,
        price: 100,
        beds: 3,
      }),
    },
    companyClient: { findMany: jest.fn().mockResolvedValue([]) },
    preferenceShare: { findMany: jest.fn().mockResolvedValue([]) },
    alert: { findMany: jest.fn().mockResolvedValue([]) },
    storyEvent: { groupBy: jest.fn().mockResolvedValue([]) },
  };
  return { db, client: db as unknown as PrismaClient };
}

describe('matchingClients (D2)', () => {
  it("only its own listing, book and shares are read; another's listing is null", async () => {
    const { db, client } = setup();
    db.preferenceShare.findMany.mockResolvedValue([
      { customerIdentityId: 'p-a' },
    ]);
    await matchingClients(client, BIZ, 'prop', ['a']);
    expect(db.property.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'prop', identityId: BIZ } }),
    );
    expect(db.companyClient.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { companyIdentityId: BIZ, id: { in: ['a'] } },
      }),
    );
    expect(db.preferenceShare.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { businessIdentityId: BIZ, revokedAt: null },
      }),
    );
    expect(db.alert.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          identityId: { in: ['p-a'] },
          type: 'PROPERTIES',
          isActive: true,
        },
      }),
    );
    db.property.findFirst.mockResolvedValue(null);
    await expect(matchingClients(client, BIZ, 'x')).resolves.toBeNull();
  });

  it('a closed or expired listing suits nobody', async () => {
    const { db, client } = setup();
    db.property.findFirst.mockResolvedValue({ status: 'CLOSED' });
    await expect(matchingClients(client, BIZ, 'prop')).resolves.toEqual([]);
    expect(db.companyClient.findMany).not.toHaveBeenCalled();
  });

  it('a client with nothing known, or who stopped sharing, is not listed', async () => {
    const { db, client } = setup();
    db.companyClient.findMany.mockResolvedValue([entry('a', null)]);
    await expect(matchingClients(client, BIZ, 'prop')).resolves.toEqual([]);
    expect(db.alert.findMany).not.toHaveBeenCalled();

    db.preferenceShare.findMany.mockResolvedValue([
      { customerIdentityId: 'p-a' },
    ]);
    db.alert.findMany.mockResolvedValue([alert('p-a')]);
    await expect(matchingClients(client, BIZ, 'prop')).resolves.toEqual([
      expect.objectContaining({ clientId: 'a', source: 'shared', matched: 2 }),
    ]);
  });

  it('a shared search of someone outside the book adds nobody', async () => {
    const { db, client } = setup();
    db.preferenceShare.findMany.mockResolvedValue([
      { customerIdentityId: 'stranger' },
    ]);
    db.alert.findMany.mockResolvedValue([alert('stranger')]);
    await expect(matchingClients(client, BIZ, 'prop')).resolves.toEqual([]);
  });

  it('best first; ties by latest action, then newest in the book', async () => {
    const { db, client } = setup();
    db.companyClient.findMany.mockResolvedValue([
      entry('partly', note({ budgetMax: 100, bedsMin: 9 })),
      entry('old', note({}), 1),
      entry('new', note({}), 5),
      entry('active', note({}), 1),
      entry('more', note({ budgetMax: 100 })),
    ]);
    db.storyEvent.groupBy.mockResolvedValue([
      { actorIdentityId: 'p-active', _max: { createdAt: day(9) } },
    ]);
    const found = await matchingClients(client, BIZ, 'prop');
    expect(found?.map((m) => m.clientId)).toEqual([
      'more',
      'active',
      'new',
      'old',
      'partly',
    ]);
  });
});
