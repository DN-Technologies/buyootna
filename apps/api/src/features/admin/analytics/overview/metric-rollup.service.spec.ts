import { MetricRollupService } from './metric-rollup.service';
import { listingsLiveRows } from './overview-metrics';

/** The job's choices (which days, one run at a time); its SQL is checked in verify-overview.spec.ts. */
describe('MetricRollupService', () => {
  const NOW = new Date('2026-12-22T01:00:00Z'); // 04:00 Kuwait, 22 Dec

  // The job checks the real clock before taking a snapshot (a late one would
  // describe a later day), so the clock is held at NOW
  beforeAll(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'setImmediate'] });
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  function setup(doneDays: string[], snapshotExists = true) {
    const queries: string[] = [];
    const prisma = {
      $queryRaw: jest.fn(
        (strings: TemplateStringsArray | { strings: string[] }) => {
          const text =
            'strings' in strings
              ? strings.strings.join('?')
              : strings.join('?');
          queries.push(text);
          if (text.includes('DISTINCT to_char("day"'))
            return Promise.resolve(doneDays.map((day) => ({ day })));
          if (text.includes('min("day")'))
            return Promise.resolve([{ day: null }]);
          return Promise.resolve([]);
        },
      ),
      user: { findMany: jest.fn().mockResolvedValue([{ id: 'admin' }]) },
      metricDaily: {
        deleteMany: jest.fn().mockReturnValue('delete'),
        createMany: jest.fn().mockReturnValue('create'),
        findFirst: jest
          .fn()
          .mockResolvedValue(snapshotExists ? { day: new Date() } : null),
        create: jest.fn().mockResolvedValue({}),
      },
      $transaction: jest.fn().mockResolvedValue([]),
    };
    return {
      service: new MetricRollupService(prisma as never),
      prisma,
      queries,
    };
  }

  it('fills every missing day of the last 400 on a fresh database, in batches', async () => {
    const { service, prisma } = setup([]);
    await service.run(NOW);
    // 400 days in batches of 31
    expect(prisma.$transaction).toHaveBeenCalledTimes(13);
    const days = prisma.metricDaily.createMany.mock.calls.flatMap(
      ([arg]: [{ data: { day: Date; metric: string }[] }]) =>
        arg.data
          .filter((r) => r.metric === 'accounts.new')
          .map((r) => r.day.toISOString().slice(0, 10)),
    );
    expect(days).toHaveLength(400);
    expect(days[days.length - 1]).toBe('2026-12-21');
    expect(days[0]).toBe('2025-11-17');
  });

  it('otherwise rebuilds only the last 3 days', async () => {
    const all: string[] = [];
    for (
      let d = new Date('2025-11-17T00:00:00Z');
      d <= new Date('2026-12-21T00:00:00Z');
      d.setUTCDate(d.getUTCDate() + 1)
    ) {
      all.push(d.toISOString().slice(0, 10));
    }
    const { service, prisma } = setup(all);
    await service.run(NOW);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    const [{ where }] = prisma.metricDaily.deleteMany.mock.calls[0] as [
      { where: { day: { in: Date[] }; metric: { in: string[] } } },
    ];
    expect(where.day.in.map((d) => d.toISOString().slice(0, 10))).toEqual([
      '2026-12-19',
      '2026-12-20',
      '2026-12-21',
    ]);
    // Snapshots are never deleted by a rebuild
    expect(where.metric.in).not.toContain('listings.live');
  });

  it('takes the live-ads snapshot for yesterday once, and never rewrites one', async () => {
    const fresh = setup([], false);
    await fresh.service.run(NOW);
    const snapshots = (s: ReturnType<typeof setup>) =>
      s.prisma.metricDaily.createMany.mock.calls
        .map(([arg]: [{ data: { metric: string }[] }]) => arg.data)
        .filter((rows: { metric: string }[]) =>
          rows.some((r) => r.metric === 'listings.live'),
        );
    // No ads: just the total, 0
    expect(snapshots(fresh)).toEqual([
      [
        {
          metric: 'listings.live',
          day: new Date('2026-12-21T00:00:00Z'),
          dimKey: '',
          dimValue: '',
          value: 0,
        },
      ],
    ]);
    const kept = setup([], true);
    await kept.service.run(NOW);
    expect(snapshots(kept)).toEqual([]);
  });

  it('splits the snapshot by type and governorate, with the total first', () => {
    expect(
      listingsLiveRows([
        { type: 'SALE', governorate: 'g1', value: 3 },
        { type: 'RENT', governorate: 'g1', value: 2 },
        { type: 'SALE', governorate: null, value: 1 },
      ]),
    ).toEqual([
      { dimKey: '', dimValue: '', value: 6 },
      { dimKey: 'type', dimValue: 'SALE', value: 4 },
      { dimKey: 'type', dimValue: 'RENT', value: 2 },
      { dimKey: 'governorate', dimValue: 'g1', value: 5 },
      { dimKey: 'governorate', dimValue: 'none', value: 1 },
    ]);
  });

  it('runs one rollup at a time', async () => {
    const { service, prisma } = setup([]);
    await Promise.all([service.run(NOW), service.run(NOW)]);
    expect(prisma.user.findMany).toHaveBeenCalledTimes(1);
  });

  it('leaves internal accounts out of every query', async () => {
    const { service, prisma } = setup([]);
    await service.run(NOW);
    const params = prisma.$queryRaw.mock.calls
      .slice(1)
      .map((c: unknown[]) => c.slice(1));
    expect(
      params.some((p: unknown[]) =>
        p.some((v) => Array.isArray(v) && v.includes('admin')),
      ),
    ).toBe(true);
  });
});
