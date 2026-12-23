import { BadRequestException } from '@nestjs/common';
import { AdminGrowthService } from './admin-growth.service';
import {
  averageRetention,
  cellState,
  cohortWeeks,
  lifecycleWeeks,
  shapeCohorts,
  shapeGrowthDays,
  shapeLifecycle,
  weekStartOf,
} from './growth-math';

// 2026-12-22 is a Tuesday; its week starts Saturday 2026-12-19
const TODAY = '2026-12-22';
const NOW = new Date('2026-12-22T09:00:00Z');

describe('growth math', () => {
  it('starts weeks on Saturday', () => {
    expect(weekStartOf('2026-12-19')).toBe('2026-12-19'); // Saturday
    expect(weekStartOf('2026-12-25')).toBe('2026-12-19'); // Friday
    expect(weekStartOf('2026-12-26')).toBe('2026-12-26');
    expect(weekStartOf('2026-12-20')).toBe('2026-12-19'); // Sunday
  });

  it('shows cohorts only from the history’s first week, at most 9', () => {
    expect(cohortWeeks(TODAY, null)).toEqual([]);
    expect(cohortWeeks(TODAY, '2026-12-08')).toEqual([
      '2026-12-05',
      '2026-12-12',
      '2026-12-19',
    ]);
    const long = cohortWeeks(TODAY, '2025-01-01');
    expect(long).toHaveLength(9);
    expect(long[8]).toBe('2026-12-19');
    expect(long[0]).toBe('2026-10-24');
  });

  it('marks cells future, open, incomplete or final', () => {
    // History from Tuesday 2026-12-08, inside the week of 12-05
    expect(cellState('2026-12-05', 0, TODAY, '2026-12-08')).toBe('incomplete');
    expect(cellState('2026-12-05', 1, TODAY, '2026-12-08')).toBe('final');
    expect(cellState('2026-12-05', 2, TODAY, '2026-12-08')).toBe('open');
    expect(cellState('2026-12-05', 3, TODAY, '2026-12-08')).toBe('future');
  });

  it('shapes cohorts with shares and nothing for future cells', () => {
    const weeks = ['2026-12-05', '2026-12-12'];
    const rows = [
      { wk: '2026-12-05', n: 0, size: 4, active: 4 },
      { wk: '2026-12-05', n: 1, size: 4, active: 2 },
      { wk: '2026-12-05', n: 2, size: 4, active: 1 },
      { wk: '2026-12-12', n: 0, size: 10, active: 9 },
      { wk: '2026-12-12', n: 1, size: 10, active: 3 },
    ];
    const cohorts = shapeCohorts(weeks, rows, TODAY, '2026-12-05');
    expect(cohorts[0].size).toBe(4);
    expect(
      cohorts[0].cells.slice(0, 4).map((c) => [c.active, c.share, c.state]),
    ).toEqual([
      [4, 1, 'final'],
      [2, 0.5, 'final'],
      [1, 0.25, 'open'],
      [null, null, 'future'],
    ]);
    expect(cohorts[1].cells[1]).toEqual({
      n: 1,
      active: 3,
      share: 0.3,
      state: 'open',
    });
    // W0 final in both (14 accounts, 13 active); W1 final only for 12-05
    const avg = averageRetention(cohorts);
    expect(avg[0]).toBeCloseTo(13 / 14, 3);
    expect(avg[1]).toBe(0.5);
    expect(avg[2]).toBeNull();
  });

  it('gives an empty cohort zeros, not a share', () => {
    const [c] = shapeCohorts(['2026-12-19'], [], TODAY, '2026-12-01');
    expect(c.size).toBe(0);
    expect(c.cells[0]).toEqual({ n: 0, active: 0, share: null, state: 'open' });
  });

  it('keeps lifecycle weeks that the history reaches, flags partial ones', () => {
    const weeks = lifecycleWeeks(TODAY);
    expect(weeks).toHaveLength(12);
    expect(weeks[11]).toBe('2026-12-19');
    const life = shapeLifecycle(
      weeks,
      [{ wk: '2026-12-12', new: 2, returning: 1, resurrecting: 0, dormant: 3 }],
      TODAY,
      '2026-12-05',
    );
    expect(life.map((w) => w.weekStart)).toEqual([
      '2026-12-05',
      '2026-12-12',
      '2026-12-19',
    ]);
    expect(life[0].complete).toBe(false);
    expect(life[1]).toMatchObject({
      new: 2,
      dormant: 3,
      complete: true,
      partial: false,
    });
    expect(life[2].partial).toBe(true);
    expect(shapeLifecycle(weeks, [], TODAY, null)).toEqual([]);
  });

  it('fills every day of the range, zero where nothing happened', () => {
    const days = shapeGrowthDays(
      '2026-12-20',
      '2026-12-22',
      [
        {
          day: '2026-12-21',
          accounts: 3,
          INDIVIDUAL: 3,
          COMPANY: 1,
          OFFICE: 0,
          PROVIDER: 0,
        },
      ],
      TODAY,
    );
    expect(
      days.map((d) => [
        d.day,
        d.newAccounts,
        d.newPersonas.COMPANY,
        d.partialDay,
      ]),
    ).toEqual([
      ['2026-12-20', 0, 0, false],
      ['2026-12-21', 3, 1, false],
      ['2026-12-22', 0, 0, true],
    ]);
  });
});

describe('AdminGrowthService', () => {
  const internal = [{ id: 'admin-1' }];
  const makePrisma = (queryResults: unknown[]) => {
    const queue = [...queryResults];
    const tx = {
      $executeRaw: jest.fn().mockResolvedValue(0),
      $queryRaw: jest
        .fn()
        .mockImplementation(() => Promise.resolve(queue.shift() ?? [])),
    };
    return {
      tx,
      prisma: {
        user: { findMany: jest.fn().mockResolvedValue(internal) },
        $transaction: jest.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
      },
    };
  };

  it('defaults to 30 days to today and refuses bad ranges', () => {
    const service = new AdminGrowthService({} as never);
    expect(service.resolveRange({}, NOW)).toEqual({
      from: '2026-11-23',
      to: TODAY,
      today: TODAY,
    });
    // A future end is cut to today
    expect(service.resolveRange({ to: '2027-01-05' }, NOW).to).toBe(TODAY);
    expect(() => service.resolveRange({ from: '2026-13-01' }, NOW)).toThrow(
      BadRequestException,
    );
    expect(() =>
      service.resolveRange({ from: '2026-12-10', to: '2026-12-01' }, NOW),
    ).toThrow(BadRequestException);
    expect(() =>
      service.resolveRange({ from: '2026-01-01', to: '2026-12-01' }, NOW),
    ).toThrow(/92/);
  });

  it('adds up the growth rows and compares with the days before', async () => {
    const { prisma, tx } = makePrisma([
      // accounts per day, including the compare window
      [
        { day: '2026-12-20', n: 2n },
        { day: '2026-12-22', n: 1n },
        { day: '2026-12-18', n: 6n },
      ],
      // personas
      [
        { day: '2026-12-20', type: 'INDIVIDUAL', n: 2n },
        { day: '2026-12-22', type: 'COMPANY', n: 1n },
      ],
      // sign-up methods
      [
        { method: 'phone', n: 2n },
        { method: 'apple', n: 1n },
      ],
      // suspensions
      [{ started: 3n, accounts: 2n, reactivated: 1n, timed: 2n }],
      // reasons
      [
        { reason: 'not_using', n: 2n },
        { reason: 'other', n: 1n },
        { reason: 'gone', n: 9n },
      ],
    ]);
    const service = new AdminGrowthService(prisma as never);
    const out = await service.growth({ from: '2026-12-20', to: TODAY }, NOW);
    expect(out.previousFrom).toBe('2026-12-17');
    expect(out.previousTo).toBe('2026-12-19');
    expect(out.excludedAccounts).toBe(1);
    expect(out.days.map((d) => d.newAccounts)).toEqual([2, 0, 1]);
    expect(out.totals.newAccounts).toBe(3);
    expect(out.totals.previousNewAccounts).toBe(6);
    expect(out.totals.changePct).toBe(-50);
    expect(out.totals.newPersonas).toEqual({
      INDIVIDUAL: 2,
      COMPANY: 1,
      OFFICE: 0,
      PROVIDER: 0,
    });
    expect(out.totals.signUpMethods).toEqual({
      phone: 2,
      email: 0,
      google: 0,
      apple: 1,
    });
    // An unknown reason id isn't invented into the list
    expect(out.totals.suspensions).toEqual({
      started: 3,
      accounts: 2,
      reactivated: 1,
      timed: 2,
      reasons: { temp_break: 0, not_using: 2, technical: 0, other: 1 },
    });
    expect(tx.$executeRaw).toHaveBeenCalled();
  });

  it('returns no cohorts before any activity is recorded', async () => {
    const { prisma, tx } = makePrisma([[{ day: null }]]);
    const service = new AdminGrowthService(prisma as never);
    const out = await service.retention(NOW);
    expect(out.historyStartsOn).toBeNull();
    expect(out.cohorts).toEqual([]);
    expect(out.lifecycle).toEqual([]);
    // Only the history lookup ran
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('checks the cell asked for before querying', async () => {
    const { prisma } = makePrisma([]);
    const service = new AdminGrowthService(prisma as never);
    // Not a Saturday
    await expect(
      service.cohortUsers({ week: '2026-12-20', n: 0 }, NOW),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.cohortUsers({ week: '2026-12-12', n: 9 }, NOW),
    ).rejects.toThrow(BadRequestException);
    // W+2 of 12-12 is next week
    await expect(
      service.cohortUsers({ week: '2026-12-12', n: 2 }, NOW),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.user.findMany).not.toHaveBeenCalled();
  });

  it('pages a cell’s accounts and drops the window total from each row', async () => {
    const { prisma } = makePrisma([
      [
        {
          id: 'u1',
          name: 'أحمد',
          phone: '+96550000001',
          email: null,
          createdDay: '2026-12-13',
          lastActiveDay: '2026-12-21',
          total: 51n,
        },
      ],
    ]);
    const service = new AdminGrowthService(prisma as never);
    const out = await service.cohortUsers(
      { week: '2026-12-12', n: 1, page: 2 },
      NOW,
    );
    expect(out).toMatchObject({
      total: 51,
      page: 2,
      pageSize: 50,
      active: true,
    });
    expect(out.users[0]).toEqual({
      id: 'u1',
      name: 'أحمد',
      phone: '+96550000001',
      email: null,
      createdDay: '2026-12-13',
      lastActiveDay: '2026-12-21',
    });
  });
});
