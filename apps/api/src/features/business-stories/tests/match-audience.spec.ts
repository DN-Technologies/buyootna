import { BadRequestException } from '@nestjs/common';
import type { PrismaClient } from '@prisma/client';

import {
  assertMatchForListing,
  computeStoryAudience,
  resolveStoryAudience,
} from '../audience/story-audience.resolver';
import * as loader from '../matching/matching-clients';

const BIZ = 'biz-ident';
const PROP = 'prop-1';

function setup(rows: { id: string; listMemberships?: object[] }[] = []) {
  const db = {
    identity: {
      findUniqueOrThrow: jest.fn().mockResolvedValue({ userId: 'biz-user' }),
    },
    companyClient: {
      count: jest.fn(({ where }: { where: { id: { in: string[] } } }) =>
        Promise.resolve(where.id.in.length),
      ),
      findMany: jest
        .fn()
        .mockResolvedValueOnce(
          rows.map((r) => ({ ...r, clientIdentityId: `p-${r.id}` })),
        )
        .mockResolvedValue([]),
    },
    clientList: { count: jest.fn().mockResolvedValue(1) },
  };
  return { db, client: db as unknown as PrismaClient };
}
const where = (db: ReturnType<typeof setup>['db']) =>
  (db.companyClient.findMany.mock.calls[0] as [{ where: { OR: unknown[] } }])[0]
    .where.OR;

describe('computeStoryAudience with matches (D2)', () => {
  let found: jest.SpyInstance;
  beforeEach(() => {
    found = jest.spyOn(loader, 'matchingClients');
  });
  afterEach(() => jest.restoreAllMocks());

  it('matches alone are a choice: those members exactly, with «match» as why', async () => {
    const { db, client } = setup([{ id: 'a' }, { id: 'b' }]);
    found.mockResolvedValue([{ clientId: 'b' }, { clientId: 'a' }]);
    const match = { propertyId: PROP, clientIds: ['a', 'b'] };
    const result = await computeStoryAudience(client, BIZ, {
      mode: 'SELECTED',
      match,
    });
    expect(found).toHaveBeenCalledWith(client, BIZ, PROP, ['a', 'b']);
    expect(where(db)).toEqual([{ id: { in: ['b', 'a'] } }]);
    expect(result?.members).toEqual([
      { viewerIdentityId: 'p-a', clientId: 'a', reason: 'match' },
      { viewerIdentityId: 'p-b', clientId: 'b', reason: 'match' },
    ]);
    expect(result?.spec).toEqual({
      mode: 'SELECTED',
      clientIds: [],
      listIds: [],
      match,
    });
  });

  it('one it no longer suits (stopped sharing) is left out; none left is refused', async () => {
    const choice = {
      mode: 'SELECTED' as const,
      match: { propertyId: PROP, clientIds: ['a', 'b'] },
    };
    const first = setup([{ id: 'a' }]);
    found.mockResolvedValue([{ clientId: 'a' }]);
    await computeStoryAudience(first.client, BIZ, choice);
    expect(where(first.db)).toEqual([{ id: { in: ['a'] } }]);

    const second = setup();
    found.mockResolvedValue([]);
    await expect(
      resolveStoryAudience(second.client, BIZ, choice),
    ).rejects.toThrow(new BadRequestException('لا يوجد عملاء في هذا الجمهور'));
    // Nobody, not the whole book
    expect(where(second.db)).toEqual([]);
  });

  it('why: by name first, then match, then the list', async () => {
    const l = [{ listId: 'l1' }];
    const { client } = setup([
      { id: 'a', listMemberships: l },
      { id: 'b', listMemberships: l },
      { id: 'c', listMemberships: l },
    ]);
    found.mockResolvedValue([{ clientId: 'a' }, { clientId: 'b' }]);
    const result = await computeStoryAudience(client, BIZ, {
      mode: 'SELECTED',
      clientIds: ['a'],
      listIds: ['l1'],
      match: { propertyId: PROP, clientIds: ['a', 'b'] },
    });
    expect(result?.members.map((m) => m.reason)).toEqual([
      'client',
      'match',
      'list:l1',
    ]);
  });

  it("another business's client or listing is refused", async () => {
    const choice = {
      mode: 'SELECTED' as const,
      match: { propertyId: PROP, clientIds: ['a'] },
    };
    const { db, client } = setup();
    db.companyClient.count.mockResolvedValue(0);
    await expect(computeStoryAudience(client, BIZ, choice)).rejects.toThrow(
      new BadRequestException('عميل غير موجود'),
    );
    expect(found).not.toHaveBeenCalled();

    found.mockResolvedValue(null);
    await expect(
      computeStoryAudience(setup().client, BIZ, choice),
    ).rejects.toThrow(new BadRequestException('إعلان غير موجود'));
  });

  it('ignored for every client: nothing looked up', async () => {
    await computeStoryAudience(setup().client, BIZ, {
      mode: 'ALL_CLIENTS',
      match: { propertyId: PROP, clientIds: ['a'] },
    });
    expect(found).not.toHaveBeenCalled();
  });
});

describe('assertMatchForListing (D2)', () => {
  const choice = {
    mode: 'SELECTED' as const,
    match: { propertyId: PROP, clientIds: ['a'] },
  };
  it("matches go only with the story's own listing", () => {
    expect(() => assertMatchForListing(choice, PROP)).not.toThrow();
    expect(() => assertMatchForListing(undefined, undefined)).not.toThrow();
    expect(() => assertMatchForListing(choice, 'prop-2')).toThrow(
      BadRequestException,
    );
    expect(() => assertMatchForListing(choice, undefined)).toThrow(
      BadRequestException,
    );
  });
});
