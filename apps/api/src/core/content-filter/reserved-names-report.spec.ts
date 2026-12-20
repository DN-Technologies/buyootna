import type { PrismaClient } from '@prisma/client';

import { findReservedNames } from './reserved-names-report';

const profile = (id: string, name: string | null, userId = `u-${id}`) => ({
  id: `row-${id}`,
  identityId: id,
  name,
  identity: { userId },
});

describe('reserved names report', () => {
  it('lists the reserved names in every table, reading only', async () => {
    const model = (rows: unknown[]) => ({
      findMany: jest.fn().mockResolvedValue(rows),
      update: jest.fn(),
      updateMany: jest.fn(),
    });
    const prisma = {
      user: model([
        { id: 'u1', name: 'بيوتنا' },
        { id: 'u2', name: 'مستخدم بيوتنا' },
        { id: 'u3', name: null },
      ]),
      individualIdentityData: model([
        profile('i1', 'Buyootna'),
        profile('i2', 'أحمد'),
      ]),
      companyIdentityData: model([
        profile('c1', 'دعم بيوتنا'),
        profile('c2', 'عقارات بيوتنا الكويت'),
      ]),
      officeIdentityData: model([profile('o1', 'إدارة بيوتنا')]),
      providerIdentityData: model([profile('p1', 'BUYOOTNA SUPPORT')]),
    };

    const matches = await findReservedNames(prisma as unknown as PrismaClient);

    expect(matches).toEqual([
      { table: 'User', id: 'u1', userId: 'u1', name: 'بيوتنا' },
      {
        table: 'IndividualIdentityData',
        id: 'i1',
        userId: 'u-i1',
        name: 'Buyootna',
      },
      {
        table: 'CompanyIdentityData',
        id: 'c1',
        userId: 'u-c1',
        name: 'دعم بيوتنا',
      },
      {
        table: 'OfficeIdentityData',
        id: 'o1',
        userId: 'u-o1',
        name: 'إدارة بيوتنا',
      },
      {
        table: 'ProviderIdentityData',
        id: 'p1',
        userId: 'u-p1',
        name: 'BUYOOTNA SUPPORT',
      },
    ]);
    for (const m of Object.values(prisma)) {
      expect(m.update).not.toHaveBeenCalled();
      expect(m.updateMany).not.toHaveBeenCalled();
    }
  });

  it('reads a large table page by page', async () => {
    const page = (from: number, n: number) =>
      Array.from({ length: n }, (_, i) => ({
        id: `u${String(from + i).padStart(5, '0')}`,
        name: from + i === 2500 ? 'بيوتنا' : 'أحمد',
      }));
    const users = jest
      .fn()
      .mockResolvedValueOnce(page(0, 2000))
      .mockResolvedValueOnce(page(2000, 600));
    const empty = { findMany: jest.fn().mockResolvedValue([]) };
    const prisma = {
      user: { findMany: users },
      individualIdentityData: empty,
      companyIdentityData: empty,
      officeIdentityData: empty,
      providerIdentityData: empty,
    };

    const matches = await findReservedNames(prisma as unknown as PrismaClient);

    expect(matches.map((m) => m.id)).toEqual(['u02500']);
    expect(users).toHaveBeenCalledTimes(2);
    expect(users).toHaveBeenLastCalledWith(
      expect.objectContaining({ skip: 1, cursor: { id: 'u01999' } }),
    );
  });
});
