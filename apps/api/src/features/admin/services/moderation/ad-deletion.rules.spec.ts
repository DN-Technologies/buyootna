import type { PrismaService } from '../../../../core/prisma/prisma.service';
import {
  ADMIN_DELETE_DEFAULT_REASON,
  findDeletedAds,
} from './ad-deletion.rules';

describe('findDeletedAds (D34)', () => {
  const at = new Date('2026-12-13T10:00:00Z');
  const setup = (logs: unknown[], admins: unknown[] = []) => {
    const prisma = {
      propertyDeletionLog: { findMany: jest.fn().mockResolvedValue(logs) },
      user: { findMany: jest.fn().mockResolvedValue(admins) },
    };
    return { prisma, run: (ids: string[]) =>
      findDeletedAds(prisma as unknown as PrismaService, ids) };
  };

  it('returns nothing without personas, without querying', async () => {
    const { prisma, run } = setup([]);
    expect((await run([])).size).toBe(0);
    expect(prisma.propertyDeletionLog.findMany).not.toHaveBeenCalled();
  });

  it('lists the snapshot as a DELETED ad with who, when and why', async () => {
    const { run } = setup(
      [
        {
          identityId: 'id-1',
          createdAt: at,
          reason: 'إعلان مكرر',
          deletedByAdminId: 'admin-1',
          snapshot: { id: 'p1', referenceNumber: 1, isHidden: true, status: 'ACTIVE' },
        },
      ],
      [{ id: 'admin-1', name: 'أحمد سالم', email: 'a@x.com' }],
    );

    const ads = (await run(['id-1'])).get('id-1');
    expect(ads).toEqual([
      {
        id: 'p1',
        referenceNumber: 1,
        status: 'DELETED',
        isHidden: false,
        isFeatured: false,
        deletion: {
          deletedAt: at.toISOString(),
          reason: 'إعلان مكرر',
          deletedBy: { id: 'admin-1', name: 'أحمد سالم' },
        },
      },
    ]);
  });

  it('hides the default reason and survives a removed admin', async () => {
    const { run } = setup([
      {
        identityId: 'id-1',
        createdAt: at,
        reason: ADMIN_DELETE_DEFAULT_REASON,
        deletedByAdminId: 'gone',
        snapshot: { id: 'p1' },
      },
    ]);
    const [ad] = (await run(['id-1'])).get('id-1') ?? [];
    expect(ad.deletion).toEqual({
      deletedAt: at.toISOString(),
      reason: null,
      deletedBy: { id: 'gone', name: 'مشرف' },
    });
  });
});
