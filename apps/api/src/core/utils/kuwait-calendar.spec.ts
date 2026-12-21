import {
  WEEK_START_DAY,
  kuwaitDayStart,
  kuwaitMonthStart,
  kuwaitWeekStart,
  kuwaitYearMonth,
} from './kuwait-calendar';

const at = (iso: string) => new Date(iso);

describe('kuwait-calendar', () => {
  describe('kuwaitDayStart', () => {
    it('is 21:00 UTC the evening before', () => {
      expect(kuwaitDayStart(at('2026-12-20T10:00:00Z')).toISOString()).toBe(
        '2026-12-19T21:00:00.000Z',
      );
    });

    it('turns over at midnight Kuwait time, not UTC midnight', () => {
      // 23:59:59 Kuwait on the 19th
      expect(kuwaitDayStart(at('2026-12-19T20:59:59Z')).toISOString()).toBe(
        '2026-12-18T21:00:00.000Z',
      );
      // 00:00 Kuwait on the 20th
      expect(kuwaitDayStart(at('2026-12-19T21:00:00Z')).toISOString()).toBe(
        '2026-12-19T21:00:00.000Z',
      );
      // 01:30 Kuwait on the 20th is still the 19th in UTC
      expect(kuwaitDayStart(at('2026-12-19T22:30:00Z')).toISOString()).toBe(
        '2026-12-19T21:00:00.000Z',
      );
    });

    it('steps back whole Kuwait days', () => {
      expect(kuwaitDayStart(at('2026-12-20T10:00:00Z'), 7).toISOString()).toBe(
        '2026-12-12T21:00:00.000Z',
      );
      // -1: where today ends
      expect(kuwaitDayStart(at('2026-12-20T10:00:00Z'), -1).toISOString()).toBe(
        '2026-12-20T21:00:00.000Z',
      );
    });
  });

  describe('kuwaitMonthStart', () => {
    it('puts 01:00 Kuwait on the 1st in the new month, though UTC is still in the old one', () => {
      // 2027-01-01 01:00 Kuwait = 2026-12-31 22:00 UTC
      const now = at('2026-12-31T22:00:00Z');
      expect(kuwaitMonthStart(now).toISOString()).toBe(
        '2026-12-31T21:00:00.000Z',
      );
      expect(kuwaitYearMonth(now)).toEqual({ year: 2027, month: 0 });
      expect(kuwaitMonthStart(now, 1).toISOString()).toBe(
        '2026-11-30T21:00:00.000Z',
      );
    });

    it('keeps 23:59 Kuwait on the last day in the old month', () => {
      const now = at('2026-12-31T20:59:59Z');
      expect(kuwaitMonthStart(now).toISOString()).toBe(
        '2026-11-30T21:00:00.000Z',
      );
      expect(kuwaitYearMonth(now)).toEqual({ year: 2026, month: 11 });
    });

    it('crosses years both ways, and -1 is where this month ends', () => {
      const now = at('2027-01-15T12:00:00Z');
      expect(kuwaitMonthStart(now, 11).toISOString()).toBe(
        '2026-01-31T21:00:00.000Z',
      );
      expect(kuwaitMonthStart(now, -1).toISOString()).toBe(
        '2027-01-31T21:00:00.000Z',
      );
    });

    it('does not depend on the server time zone', () => {
      const original = process.env.TZ;
      try {
        process.env.TZ = 'America/Los_Angeles';
        expect(kuwaitMonthStart(at('2026-12-31T22:00:00Z')).toISOString()).toBe(
          '2026-12-31T21:00:00.000Z',
        );
      } finally {
        process.env.TZ = original;
      }
    });
  });

  describe('kuwaitWeekStart', () => {
    it('starts on Saturday (provisional D9)', () => {
      expect(WEEK_START_DAY).toBe(6);
    });

    it('a Saturday morning in Kuwait is the first day of the week', () => {
      // Sat 2026-12-19 00:30 Kuwait = Fri 21:30 UTC
      expect(kuwaitWeekStart(at('2026-12-18T21:30:00Z')).toISOString()).toBe(
        '2026-12-18T21:00:00.000Z',
      );
    });

    it('Friday 23:59 Kuwait is still the previous week', () => {
      expect(kuwaitWeekStart(at('2026-12-18T20:59:59Z')).toISOString()).toBe(
        '2026-12-11T21:00:00.000Z',
      );
    });

    it('steps back whole weeks', () => {
      // Sun 2026-12-20 noon Kuwait
      expect(kuwaitWeekStart(at('2026-12-20T09:00:00Z'), 1).toISOString()).toBe(
        '2026-12-11T21:00:00.000Z',
      );
    });
  });
});
