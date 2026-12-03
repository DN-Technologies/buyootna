import { FeatureFlag, FeatureFlagState } from '@prisma/client';
import { ConflictException, NotFoundException } from '@nestjs/common';

import {
  bucketOf,
  FeatureFlagsService,
  isOnFor,
} from './feature-flags.service';

const flag = (over: Partial<FeatureFlag> = {}): FeatureFlag => ({
  key: 'new-thing',
  description: '',
  state: FeatureFlagState.OFF,
  percent: 0,
  testerUserIds: [],
  createdAt: new Date(),
  updatedAt: new Date(),
  ...over,
});

describe('isOnFor', () => {
  it('OFF is off for everyone; ON is on for everyone, signed out too', () => {
    expect(isOnFor(flag(), 'u1')).toBe(false);
    expect(isOnFor(flag({ state: FeatureFlagState.ON }), null)).toBe(true);
  });

  it('TESTERS: only the listed accounts, never signed-out callers', () => {
    const f = flag({ state: FeatureFlagState.TESTERS, testerUserIds: ['u1'] });
    expect(isOnFor(f, 'u1')).toBe(true);
    expect(isOnFor(f, 'u2')).toBe(false);
    expect(isOnFor(f, null)).toBe(false);
  });

  it('PERCENT: testers plus a stable share; 0% none, 100% everyone signed in', () => {
    const users = Array.from({ length: 1000 }, (_, i) => `user-${i}`);
    const at = (percent: number) =>
      users.filter((u) =>
        isOnFor(flag({ state: FeatureFlagState.PERCENT, percent }), u),
      );
    expect(at(0)).toHaveLength(0);
    expect(at(100)).toHaveLength(1000);
    const ten = at(10);
    expect(ten.length).toBeGreaterThan(60);
    expect(ten.length).toBeLessThan(140);
    // Raising the percent only adds people
    expect(at(30)).toEqual(expect.arrayContaining(ten));
    expect(
      isOnFor(
        flag({
          state: FeatureFlagState.PERCENT,
          percent: 0,
          testerUserIds: ['t'],
        }),
        't',
      ),
    ).toBe(true);
    expect(
      isOnFor(flag({ state: FeatureFlagState.PERCENT, percent: 100 }), null),
    ).toBe(false);
  });

  it('buckets differ between flags', () => {
    const users = Array.from({ length: 200 }, (_, i) => `user-${i}`);
    const same = users.filter((u) => bucketOf('a', u) === bucketOf('b', u));
    expect(same.length).toBeLessThan(20);
  });
});

describe('FeatureFlagsService', () => {
  const setup = (rows: FeatureFlag[]) => {
    const prisma = {
      featureFlag: {
        findMany: jest.fn().mockResolvedValue(rows),
        findUnique: jest.fn(({ where }: { where: { key: string } }) =>
          Promise.resolve(rows.find((r) => r.key === where.key) ?? null),
        ),
        create: jest.fn(({ data }: { data: Partial<FeatureFlag> }) =>
          Promise.resolve(flag(data)),
        ),
        update: jest.fn(({ data }: { data: Partial<FeatureFlag> }) =>
          Promise.resolve(flag(data)),
        ),
      },
    };
    const audit = { log: jest.fn() };
    return {
      service: new FeatureFlagsService(prisma as never, audit as never),
      prisma,
      audit,
    };
  };

  it('resolves every flag for the caller; unknown keys are off', async () => {
    const { service } = setup([
      flag({ key: 'a', state: FeatureFlagState.ON }),
      flag({
        key: 'b',
        state: FeatureFlagState.TESTERS,
        testerUserIds: ['u1'],
      }),
    ]);
    await expect(service.resolvedFor('u2')).resolves.toEqual({
      a: true,
      b: false,
    });
    await expect(service.isEnabled('b', 'u1')).resolves.toBe(true);
    await expect(service.isEnabled('nope', 'u1')).resolves.toBe(false);
  });

  it('caches reads, and an admin change clears the cache', async () => {
    const { service, prisma } = setup([flag({ key: 'a' })]);
    await service.resolvedFor(null);
    await service.resolvedFor(null);
    expect(prisma.featureFlag.findMany).toHaveBeenCalledTimes(1);
    await service.update('a', { state: FeatureFlagState.ON }, 'admin');
    await service.resolvedFor(null);
    expect(prisma.featureFlag.findMany).toHaveBeenCalledTimes(2);
  });

  it('creates OFF by default, refuses duplicates, and audit-logs', async () => {
    const { service, prisma, audit } = setup([flag({ key: 'taken' })]);
    await service.create(
      { key: 'fresh', testerUserIds: [' u1 ', 'u1', ''] },
      'admin',
    );
    expect(prisma.featureFlag.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        key: 'fresh',
        state: 'OFF',
        testerUserIds: ['u1'],
      }),
    });
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'FEATURE_FLAG_UPDATED',
        targetId: 'fresh',
      }),
    );
    await expect(
      service.create({ key: 'taken' }, 'admin'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('updating an unknown flag is 404; a change records before/after', async () => {
    const { service, audit } = setup([flag({ key: 'a', percent: 5 })]);
    await expect(service.update('nope', {}, 'admin')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await service.update(
      'a',
      { state: FeatureFlagState.PERCENT, percent: 20 },
      'admin',
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          before: expect.objectContaining({ percent: 5 }),
          changes: { state: 'PERCENT', percent: 20 },
        }),
      }),
    );
  });
});
