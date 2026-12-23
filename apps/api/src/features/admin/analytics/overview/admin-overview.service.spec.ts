import { BadRequestException } from '@nestjs/common';
import { mean, trailingMean, weekStartOf } from './overview-metrics';
import { AdminOverviewService, kpi } from './admin-overview.service';

const NOW = new Date('2026-12-22T09:00:00Z'); // 12:00 Kuwait, 22 Dec

describe('overview metric rules', () => {
  it('means only the values present', () => {
    expect(mean([1, 2, null, 4])).toBe(2.3);
    expect(mean([null, undefined])).toBeNull();
  });

  it('gives a trailing 7-day mean, null where there is no value', () => {
    expect(trailingMean([7, null, 14, 21])).toEqual([7, null, 10.5, 14]);
    expect(trailingMean([1, 1, 1, 1, 1, 1, 1, 8]).slice(-1)).toEqual([2]);
  });

  it('starts weeks on Saturday (D9, provisional)', () => {
    expect(weekStartOf('2026-12-19')).toBe('2026-12-19'); // Saturday
    expect(weekStartOf('2026-12-25')).toBe('2026-12-19'); // Friday
    expect(weekStartOf('2026-12-26')).toBe('2026-12-26'); // Saturday
  });
});

describe('kpi', () => {
  const s = new Map([
    ['2026-12-01', 10],
    ['2026-12-02', 20],
    ['2026-12-03', 30],
    ['2026-12-04', 0],
  ]);
  const days = ['2026-12-03', '2026-12-04'];
  const prev = ['2026-12-01', '2026-12-02'];

  it('sums, averages or takes the last value, against the compare period', () => {
    expect(kpi('newAccounts', 'sum', 'accounts', s, days, prev)).toMatchObject({
      value: 30,
      previous: 30,
      changePct: 0,
    });
    expect(kpi('dau', 'mean', 'accounts', s, days, prev)).toMatchObject({
      value: 15,
      previous: 15,
    });
    expect(kpi('listingsLive', 'last', 'ads', s, days, prev)).toMatchObject({
      value: 0,
      previous: 20,
      changePct: -100,
    });
  });

  it('says «no data» (null), never 0 or 0%, when a period has no rollup', () => {
    expect(kpi('mau', 'last', 'accounts', undefined, days, prev)).toMatchObject(
      { value: null, previous: null, changePct: null },
    );
    expect(kpi('revenue', 'sum', 'kwd', s, days, ['2026-11-01'])).toMatchObject(
      { value: 30, previous: null, changePct: null },
    );
    // A baseline of 0 has no honest percentage: the portal shows «جديد»
    expect(
      kpi('revenue', 'sum', 'kwd', s, ['2026-12-01'], ['2026-12-04']).changePct,
    ).toBeNull();
  });

  it('can leave the comparison out', () => {
    expect(kpi('revenue', 'sum', 'kwd', s, days, [])).toMatchObject({
      value: 30,
      previous: null,
    });
  });
});

describe('AdminOverviewService.resolveRange', () => {
  const service = new AdminOverviewService({} as never);

  it('defaults to the 28 complete Kuwait days and the 28 before them', () => {
    expect(service.resolveRange({}, NOW)).toEqual({
      from: '2026-11-24',
      to: '2026-12-21',
      compareFrom: '2026-10-27',
      compareTo: '2026-11-23',
    });
  });

  it('stops at yesterday, and compares the same number of days', () => {
    expect(
      service.resolveRange({ from: '2026-12-15', to: '2026-12-30' }, NOW),
    ).toEqual({
      from: '2026-12-15',
      to: '2026-12-21',
      compareFrom: '2026-12-08',
      compareTo: '2026-12-14',
    });
    expect(
      service.resolveRange({ from: '2026-12-15', compare: 'none' }, NOW),
    ).toMatchObject({
      compareFrom: null,
      compareTo: null,
    });
  });

  it('refuses a range that is backwards, too long or not a date', () => {
    expect(() =>
      service.resolveRange({ from: '2026-12-20', to: '2026-12-10' }, NOW),
    ).toThrow(BadRequestException);
    expect(() =>
      service.resolveRange({ from: '2026-01-01', to: '2026-12-20' }, NOW),
    ).toThrow(BadRequestException);
    expect(() => service.resolveRange({ from: '2026-02-30' }, NOW)).toThrow(
      BadRequestException,
    );
  });
});
