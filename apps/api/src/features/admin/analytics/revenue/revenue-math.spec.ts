import { BadRequestException } from '@nestjs/common';
import { kwd, monthsEnding, ratio, resolveRevenueRange } from './revenue-math';

const NOW = new Date('2026-12-22T22:30:00Z'); // 12-23 01:30 Kuwait

describe('resolveRevenueRange', () => {
  it('defaults to the last 30 Kuwait days and the 30 before', () => {
    expect(resolveRevenueRange({}, NOW)).toEqual({
      from: '2026-11-24',
      to: '2026-12-23',
      previousFrom: '2026-10-25',
      previousTo: '2026-11-23',
    });
  });

  it('caps `to` at today, and refuses bad or too long ranges', () => {
    expect(
      resolveRevenueRange({ from: '2026-12-01', to: '2027-02-01' }, NOW).to,
    ).toBe('2026-12-23');
    expect(() => resolveRevenueRange({ from: '2026-13-01' }, NOW)).toThrow(
      BadRequestException,
    );
    expect(() =>
      resolveRevenueRange({ from: '2026-12-10', to: '2026-12-01' }, NOW),
    ).toThrow(BadRequestException);
    expect(() =>
      resolveRevenueRange({ from: '2025-12-01', to: '2026-12-22' }, NOW),
    ).toThrow(BadRequestException);
    expect(
      resolveRevenueRange({ from: '2025-12-22', to: '2026-12-22' }, NOW)
        .previousTo,
    ).toBe('2025-12-21');
  });
});

describe('monthsEnding', () => {
  it('gives 12 months across the year end, oldest first', () => {
    expect(monthsEnding('2027-02-10')).toEqual([
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ]);
  });
});

describe('kwd and ratio', () => {
  it('rounds to fils and gives no ratio of nothing', () => {
    expect(kwd(0.1 + 0.2)).toBe(0.3);
    expect(kwd(null)).toBe(0);
    expect(kwd(1.0005)).toBe(1.001);
    expect(ratio(1, 3)).toBe(0.333);
    expect(ratio(0, 0)).toBeNull();
  });
});
