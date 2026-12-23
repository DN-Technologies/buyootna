import {
  ID_IMAGES_KEEP_DAYS,
  ProviderIdRetentionService,
} from '../review/provider-id-retention.service';

const NOW = new Date('2027-06-01T00:00:00Z');

const due = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  identityId: `i-${id}`,
  status: 'APPROVED',
  frontKey: `provider-id-checks/i-${id}/f.jpg`,
  backKey: `provider-id-checks/i-${id}/b.jpg`,
  selfieKey: `provider-id-checks/i-${id}/s.jpg`,
  identity: { userId: `u-${id}` },
  ...over,
});

function setup(rows: ReturnType<typeof due>[]) {
  const prisma = {
    providerIdentityCheck: {
      findMany: jest
        .fn()
        .mockResolvedValueOnce(rows)
        .mockResolvedValue([]),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const storage = {
    deleteKeysReporting: jest.fn().mockResolvedValue({ failed: [] }),
    listKeys: jest.fn().mockResolvedValue({ objects: [], nextToken: null }),
  };
  const audit = { log: jest.fn().mockResolvedValue(undefined) };
  const service = new ProviderIdRetentionService(
    prisma as never,
    storage as never,
    audit as never,
  );
  return { service, prisma, storage, audit };
}

describe('ProviderIdRetentionService', () => {
  it('picks checks decided 90 days ago or more, and drafts left that long', () => {
    const { service } = setup([]);
    const where = service.dueWhere(NOW);
    const cutoff = new Date(NOW.getTime() - ID_IMAGES_KEEP_DAYS * 86_400_000);
    expect(where.imagesDeletedAt).toBeNull();
    expect(where.AND).toEqual([
      {
        OR: [
          {
            status: { in: ['APPROVED', 'CHANGES_REQUESTED', 'REJECTED'] },
            reviewedAt: { lte: cutoff },
          },
          { status: 'DRAFT', updatedAt: { lte: cutoff } },
        ],
      },
    ]);
    // A check still waiting for a decision is never in it
    expect(JSON.stringify(where)).not.toContain('PENDING');
  });

  it('deletes the files, then clears the keys and audits it, keeping the row', async () => {
    const { service, prisma, storage, audit } = setup([due('c1')]);
    const result = await service.run(NOW);
    expect(storage.deleteKeysReporting).toHaveBeenCalledWith([
      'provider-id-checks/i-c1/f.jpg',
      'provider-id-checks/i-c1/b.jpg',
      'provider-id-checks/i-c1/s.jpg',
    ]);
    expect(prisma.providerIdentityCheck.updateMany).toHaveBeenCalledWith({
      where: { id: 'c1', imagesDeletedAt: null },
      data: {
        frontKey: null,
        backKey: null,
        selfieKey: null,
        imagesDeletedAt: NOW,
      },
    });
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        actorType: 'SYSTEM',
        action: 'PROVIDER_ID_IMAGES_DELETED',
        targetType: 'PROVIDER_ID_CHECK',
        targetId: 'c1',
        targetUserId: 'u-c1',
      }),
    );
    expect(result).toMatchObject({ checks: 1, filesDeleted: 3, failed: 0 });
  });

  it('keeps the keys when S3 refuses a file, to try again tomorrow', async () => {
    const { service, prisma, storage, audit } = setup([due('c1'), due('c2')]);
    storage.deleteKeysReporting
      .mockResolvedValueOnce({ failed: ['provider-id-checks/i-c1/b.jpg'] })
      .mockResolvedValue({ failed: [] });
    const result = await service.run(NOW);
    expect(prisma.providerIdentityCheck.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.providerIdentityCheck.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'c2', imagesDeletedAt: null } }),
    );
    expect(audit.log).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ checks: 1, failed: 1 });
  });

  it('a row another run already cleared is not counted or audited twice', async () => {
    const { service, prisma, audit } = setup([due('c1')]);
    prisma.providerIdentityCheck.updateMany.mockResolvedValue({ count: 0 });
    const result = await service.run(NOW);
    expect(result.checks).toBe(0);
    expect(audit.log).not.toHaveBeenCalled();
  });

  it('outside production it never sweeps the bucket for orphans', async () => {
    const { service, storage } = setup([]);
    await service.run(NOW);
    expect(storage.listKeys).not.toHaveBeenCalled();
  });

  it('in production, deletes old files no check names, and leaves the rest', async () => {
    const env = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const { service, prisma, storage } = setup([]);
      const old = new Date(NOW.getTime() - 3 * 86_400_000);
      storage.listKeys.mockResolvedValue({
        objects: [
          { key: 'provider-id-checks/gone/f.jpg', lastModified: old },
          { key: 'provider-id-checks/kept/f.jpg', lastModified: old },
          // Too young: may be an upload being saved
          { key: 'provider-id-checks/new/f.jpg', lastModified: NOW },
        ],
        nextToken: null,
      });
      prisma.providerIdentityCheck.findMany.mockReset();
      prisma.providerIdentityCheck.findMany
        .mockResolvedValueOnce([]) // nothing due
        .mockResolvedValueOnce([
          { frontKey: 'provider-id-checks/kept/f.jpg', backKey: null, selfieKey: null },
        ]);
      const result = await service.run(NOW);
      expect(storage.listKeys).toHaveBeenCalledWith('provider-id-checks/', undefined);
      expect(storage.deleteKeysReporting).toHaveBeenCalledWith([
        'provider-id-checks/gone/f.jpg',
      ]);
      expect(result.orphansDeleted).toBe(1);
    } finally {
      process.env.NODE_ENV = env;
    }
  });
});
