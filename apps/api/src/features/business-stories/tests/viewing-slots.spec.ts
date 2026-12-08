import {
  freeSlots,
  isSlot,
  kuwaitDayStart,
  slotRange,
} from '../viewings/viewing-slots';

// 2026-12-08 is a Tuesday (weekday 2). 10:00 Kuwait = 07:00 UTC
const NOW = new Date('2026-12-08T07:00:00.000Z');
// Kuwait 16:00–18:00, 30-minute viewings, on Tuesday and Wednesday
const windows = [
  { weekday: 2, startMinute: 16 * 60, endMinute: 18 * 60, slotMinutes: 30 },
  { weekday: 3, startMinute: 16 * 60, endMinute: 17 * 60, slotMinutes: 30 },
];

describe('viewing slots (B3, Kuwait time)', () => {
  it('a Kuwait day starts at 21:00 UTC the evening before', () => {
    expect(kuwaitDayStart(NOW).toISOString()).toBe('2026-12-07T21:00:00.000Z');
    // 23:30 UTC is already the next Kuwait day
    expect(
      kuwaitDayStart(new Date('2026-12-08T23:30:00.000Z')).toISOString(),
    ).toBe('2026-12-08T21:00:00.000Z');
  });

  it('slot starts inside each window, in Kuwait time, per day', () => {
    const days = freeSlots(windows, [], NOW, 2);
    expect(days).toEqual([
      {
        date: '2026-12-08',
        weekday: 2,
        // 16:00, 16:30, 17:00, 17:30 Kuwait (a 30-min slot must end by 18:00)
        slots: [
          '2026-12-08T13:00:00.000Z',
          '2026-12-08T13:30:00.000Z',
          '2026-12-08T14:00:00.000Z',
          '2026-12-08T14:30:00.000Z',
        ],
      },
      {
        date: '2026-12-09',
        weekday: 3,
        slots: ['2026-12-09T13:00:00.000Z', '2026-12-09T13:30:00.000Z'],
      },
    ]);
  });

  it('taken slots and those under an hour away are left out; empty days too', () => {
    const late = new Date('2026-12-08T13:10:00.000Z'); // 16:10 Kuwait
    const days = freeSlots(
      windows,
      [new Date('2026-12-08T14:30:00.000Z')],
      late,
      2,
    );
    // Tuesday: 16:00–17:00 Kuwait are under an hour away, 17:30 is taken,
    // so the whole day is left out and Wednesday comes first
    expect(days).toEqual([
      {
        date: '2026-12-09',
        weekday: 3,
        slots: ['2026-12-09T13:00:00.000Z', '2026-12-09T13:30:00.000Z'],
      },
    ]);
  });

  it('14 days ahead by default, weekly', () => {
    const days = freeSlots(windows, [], NOW);
    expect(days.map((d) => d.date)).toEqual([
      '2026-12-08',
      '2026-12-09',
      '2026-12-15',
      '2026-12-16',
    ]);
    expect(slotRange(NOW).to.toISOString()).toBe('2026-12-21T21:00:00.000Z');
  });

  it('isSlot: only a slot start, in range, an hour ahead', () => {
    expect(isSlot(windows, new Date('2026-12-08T13:30:00.000Z'), NOW)).toBe(
      true,
    );
    // Not on the 30-minute grid
    expect(isSlot(windows, new Date('2026-12-08T13:15:00.000Z'), NOW)).toBe(
      false,
    );
    // Outside the window (18:00 Kuwait)
    expect(isSlot(windows, new Date('2026-12-08T15:00:00.000Z'), NOW)).toBe(
      false,
    );
    // A Thursday: no window
    expect(isSlot(windows, new Date('2026-12-10T13:00:00.000Z'), NOW)).toBe(
      false,
    );
    // Under an hour away
    expect(
      isSlot(
        windows,
        new Date('2026-12-08T13:00:00.000Z'),
        new Date('2026-12-08T12:30:00.000Z'),
      ),
    ).toBe(false);
    // Past the 14 days
    expect(isSlot(windows, new Date('2026-12-22T13:00:00.000Z'), NOW)).toBe(
      false,
    );
  });
});
