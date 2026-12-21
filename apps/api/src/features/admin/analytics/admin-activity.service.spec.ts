import { BadRequestException } from '@nestjs/common';
import { ActivityCountsRow, shapeActivityDays } from './admin-activity-math';
import { AdminActivityService, MAX_RANGE_DAYS } from './admin-activity.service';

const row = (
  day: string,
  over: Partial<ActivityCountsRow> = {},
): ActivityCountsRow => ({
  day,
  dauAccounts: 0,
  wauAccounts: 0,
  mauAccounts: 0,
  newAccounts: 0,
  dauPersonas: 0,
  wauPersonas: 0,
  mauPersonas: 0,
  newPersonas: 0,
  individual: 0,
  company: 0,
  office: 0,
  provider: 0,
  ...over,
});

describe('shapeActivityDays (DAU / WAU / MAU math)', () => {
  it('is null, not zero, before history starts', () => {
    const days = shapeActivityDays(
      '2026-12-18',
      '2026-12-21',
      [row('2026-12-20', { dauAccounts: 5, dauPersonas: 6 })],
      '2026-12-20',
      '2026-12-21',
    );
    expect(days.map((d) => [d.day, d.hasData, d.accounts.dau])).toEqual([
      ['2026-12-18', false, null],
      ['2026-12-19', false, null],
      ['2026-12-20', true, 5],
      // A day with history but no row is a real zero
      ['2026-12-21', true, 0],
    ]);
    expect(days[3].partialDay).toBe(true);
    expect(days[0].personas.byType).toBeNull();
  });

  it('gives WAU from the 7th day of history and MAU / stickiness from the 28th', () => {
    const start = '2026-11-01';
    const days = shapeActivityDays(
      '2026-11-06',
      '2026-11-28',
      [
        row('2026-11-06', { dauAccounts: 2, wauAccounts: 4, mauAccounts: 4 }),
        row('2026-11-07', { dauAccounts: 3, wauAccounts: 5, mauAccounts: 5 }),
        row('2026-11-27', { dauAccounts: 3, wauAccounts: 6, mauAccounts: 9 }),
        row('2026-11-28', {
          dauAccounts: 3,
          wauAccounts: 6,
          mauAccounts: 10,
          dauPersonas: 4,
          mauPersonas: 16,
        }),
      ],
      start,
      '2026-12-21',
    );
    const at = (day: string) => days.find((d) => d.day === day)!;
    // Nov 6 is the 6th day: the 7-day window isn't covered yet
    expect(at('2026-11-06').accounts).toEqual(
      expect.objectContaining({
        dau: 2,
        wau: null,
        mau: null,
        stickiness: null,
      }),
    );
    expect(at('2026-11-07').accounts).toEqual(
      expect.objectContaining({ wau: 5, mau: null }),
    );
    expect(at('2026-11-27').accounts.mau).toBeNull();
    // Nov 28 is the 28th day
    expect(at('2026-11-28').mauComplete).toBe(true);
    expect(at('2026-11-28').accounts).toEqual(
      expect.objectContaining({ dau: 3, wau: 6, mau: 10, stickiness: 0.3 }),
    );
    expect(at('2026-11-28').personas.stickiness).toBe(0.25);
  });

  it('returning = active that day minus created that day, per unit', () => {
    const [d] = shapeActivityDays(
      '2026-12-20',
      '2026-12-20',
      [
        row('2026-12-20', {
          dauAccounts: 10,
          newAccounts: 3,
          dauPersonas: 12,
          newPersonas: 4,
          individual: 9,
          company: 2,
          office: 1,
        }),
      ],
      '2026-12-01',
      '2026-12-21',
    );
    expect(d.accounts).toEqual(
      expect.objectContaining({ dau: 10, new: 3, returning: 7 }),
    );
    expect(d.personas).toEqual(
      expect.objectContaining({ dau: 12, new: 4, returning: 8 }),
    );
    expect(d.personas.byType).toEqual({
      INDIVIDUAL: 9,
      COMPANY: 2,
      OFFICE: 1,
      PROVIDER: 0,
    });
  });

  it('stickiness is null when MAU is 0', () => {
    const [d] = shapeActivityDays(
      '2026-12-20',
      '2026-12-20',
      [],
      '2026-10-01',
      '2026-12-21',
    );
    expect(d.accounts).toEqual(
      expect.objectContaining({ dau: 0, mau: 0, stickiness: null }),
    );
  });

  it('no history at all: every day is empty', () => {
    const days = shapeActivityDays(
      '2026-12-19',
      '2026-12-20',
      [],
      null,
      '2026-12-20',
    );
    expect(days.every((d) => !d.hasData && d.accounts.dau === null)).toBe(true);
  });
});

describe('AdminActivityService.resolveRange', () => {
  const service = new AdminActivityService({} as never);
  // 2026-12-21 01:00 in Kuwait
  const now = new Date('2026-12-20T22:00:00Z');

  it('defaults to the last 30 Kuwait days up to today', () => {
    expect(service.resolveRange({}, now)).toEqual({
      from: '2026-11-22',
      to: '2026-12-21',
      today: '2026-12-21',
    });
  });

  it('caps `to` at today and checks the range', () => {
    expect(
      service.resolveRange({ from: '2026-12-01', to: '2027-01-30' }, now).to,
    ).toBe('2026-12-21');
    expect(() =>
      service.resolveRange({ from: '2026-12-10', to: '2026-12-01' }, now),
    ).toThrow(BadRequestException);
    expect(() => service.resolveRange({ from: '2026-02-30' }, now)).toThrow(
      BadRequestException,
    );
    expect(() =>
      service.resolveRange({ from: '2026-01-01', to: '2026-12-01' }, now),
    ).toThrow(`${MAX_RANGE_DAYS}`);
    expect(
      service.resolveRange({ from: '2026-09-21', to: '2026-12-21' }, now).from,
    ).toBe('2026-09-21');
  });

  it('turns the bigint counts into numbers and labels the response', async () => {
    const queryRaw = jest
      .fn()
      .mockResolvedValueOnce([
        {
          day: '2026-12-21',
          dauAccounts: BigInt(2),
          wauAccounts: BigInt(2),
          mauAccounts: BigInt(2),
          newAccounts: BigInt(1),
          dauPersonas: BigInt(3),
          wauPersonas: BigInt(3),
          mauPersonas: BigInt(3),
          newPersonas: BigInt(1),
          individual: BigInt(2),
          company: BigInt(1),
          office: BigInt(0),
          provider: BigInt(0),
        },
      ])
      .mockResolvedValueOnce([{ day: '2026-12-21' }]);
    const tx = {
      $executeRaw: jest.fn().mockResolvedValue(0),
      $queryRaw: queryRaw,
    };
    const prisma = { $transaction: (fn: (t: typeof tx) => unknown) => fn(tx) };
    const result = await new AdminActivityService(prisma as never).activity(
      { from: '2026-12-21' },
      now,
    );
    expect(result).toEqual(
      expect.objectContaining({
        from: '2026-12-21',
        to: '2026-12-21',
        timezone: 'Asia/Kuwait',
        historyStartsOn: '2026-12-21',
        excludesAdmins: true,
      }),
    );
    expect(result.days[0].accounts).toEqual(
      expect.objectContaining({ dau: 2, new: 1, returning: 1, wau: null }),
    );
    expect(result.days[0].personas.dau).toBe(3);
    // The time limit is set inside the transaction
    expect(tx.$executeRaw).toHaveBeenCalled();
  });
});
