import type { PrismaService } from '../../../../core/prisma/prisma.service';
import { findAdminHides } from './ad-hide.rules';

describe('findAdminHides', () => {
  const setup = (logs: unknown[]) => {
    const prisma = {
      adminActionLog: { findMany: jest.fn().mockResolvedValue(logs) },
    };
    return {
      prisma,
      run: (ids: string[]) =>
        findAdminHides(prisma as unknown as PrismaService, ids),
    };
  };

  it('does not query without hidden ads', async () => {
    const { prisma, run } = setup([]);
    expect((await run([])).size).toBe(0);
    expect(prisma.adminActionLog.findMany).not.toHaveBeenCalled();
  });

  it('keeps the newest hide of each ad, with the admin and the reason', async () => {
    const { run } = setup([
      {
        targetId: 'p1',
        createdAt: new Date('2026-12-13T10:00:00Z'),
        metadata: { reason: 'صور مخالفة' },
        actorAdmin: { id: 'a1', name: 'أحمد سالم', email: null },
      },
      {
        targetId: 'p1',
        createdAt: new Date('2026-12-01T10:00:00Z'),
        metadata: { reason: 'قديم' },
        actorAdmin: { id: 'a2', name: 'آخر', email: null },
      },
      {
        targetId: 'p2',
        createdAt: new Date('2026-12-02T10:00:00Z'),
        metadata: null,
        actorAdmin: null,
      },
    ]);

    const hides = await run(['p1', 'p2']);
    expect(hides.get('p1')).toEqual({
      hiddenAt: '2026-12-13T10:00:00.000Z',
      reason: 'صور مخالفة',
      hiddenBy: { id: 'a1', name: 'أحمد سالم' },
    });
    expect(hides.get('p2')).toEqual({
      hiddenAt: '2026-12-02T10:00:00.000Z',
      reason: null,
      hiddenBy: null,
    });
  });
});
