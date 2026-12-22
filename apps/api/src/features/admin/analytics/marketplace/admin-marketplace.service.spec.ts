import { BadRequestException } from '@nestjs/common';
import {
  compared,
  resolveMarketRange,
  round1,
  shapeMarketDays,
  splitByPeriod,
} from './marketplace-math';

const NOW = new Date('2026-12-22T09:00:00Z');

describe('marketplace math', () => {
  it('defaults to 30 days to today, with the 30 before to compare', () => {
    expect(resolveMarketRange({}, NOW)).toEqual({
      from: '2026-11-23',
      to: '2026-12-22',
      previousFrom: '2026-10-24',
      previousTo: '2026-11-22',
      today: '2026-12-22',
    });
  });

  it('cuts a future end to today and refuses bad ranges', () => {
    expect(resolveMarketRange({ to: '2027-02-01' }, NOW).to).toBe('2026-12-22');
    expect(() => resolveMarketRange({ from: 'x' }, NOW)).toThrow(
      BadRequestException,
    );
    expect(() =>
      resolveMarketRange({ from: '2026-12-10', to: '2026-12-01' }, NOW),
    ).toThrow(BadRequestException);
    expect(() =>
      resolveMarketRange({ from: '2026-01-01', to: '2026-12-01' }, NOW),
    ).toThrow(/92/);
  });

  it('splits day rows into the range and the period before', () => {
    const range = resolveMarketRange(
      { from: '2026-12-20', to: '2026-12-22' },
      NOW,
    );
    expect(
      splitByPeriod(
        [
          { day: '2026-12-17', n: 2 },
          { day: '2026-12-19', n: 2 },
          { day: '2026-12-20', n: 1 },
          { day: '2026-12-22', n: 5 },
          // Outside both
          { day: '2026-12-16', n: 50 },
        ],
        range,
      ),
    ).toEqual({ current: 6, previous: 4, changePct: 50 });
    // Nothing before: no percentage («جديد»)
    expect(compared(3, 0)).toEqual({
      current: 3,
      previous: 0,
      changePct: null,
    });
  });

  it('fills every day, with no live number where no snapshot was taken', () => {
    const range = resolveMarketRange(
      { from: '2026-12-20', to: '2026-12-22' },
      NOW,
    );
    const days = shapeMarketDays(
      range,
      [{ day: '2026-12-21', n: 4 }],
      [
        { day: '2026-12-21', n: 1 },
        { day: '2026-12-21', n: 2 },
      ],
      new Map([['2026-12-20', 30]]),
    );
    expect(
      days.map((d) => [d.day, d.published, d.closings, d.live, d.partialDay]),
    ).toEqual([
      ['2026-12-20', 0, 0, 30, false],
      ['2026-12-21', 4, 3, null, false],
      ['2026-12-22', 0, 0, null, true],
    ]);
  });

  it('rounds to one decimal and keeps nothing as null', () => {
    expect(round1(2.349)).toBe(2.3);
    expect(round1(null)).toBeNull();
    expect(round1(undefined)).toBeNull();
    expect(round1(Number.NaN)).toBeNull();
  });
});
