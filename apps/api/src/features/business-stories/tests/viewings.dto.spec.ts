import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  BookViewingDto,
  SetViewingAvailabilityDto,
} from '../viewings/viewings.dto';

const errorsOf = async <T extends object>(cls: new () => T, plain: object) =>
  (await validate(plainToInstance(cls, plain))).map((e) => e.property);

describe('B3 viewing DTOs', () => {
  const ok = {
    slotMinutes: 30,
    windows: [{ weekday: 0, startMinute: 960, endMinute: 1200 }],
  };

  it('weekly hours: weekday 0–6, end after start, a known slot length', async () => {
    expect(await errorsOf(SetViewingAvailabilityDto, ok)).toEqual([]);
    expect(
      await errorsOf(SetViewingAvailabilityDto, { ...ok, slotMinutes: 20 }),
    ).toEqual(['slotMinutes']);
    expect(
      await errorsOf(SetViewingAvailabilityDto, {
        ...ok,
        windows: [{ weekday: 7, startMinute: 960, endMinute: 1200 }],
      }),
    ).toEqual(['windows']);
    expect(
      await errorsOf(SetViewingAvailabilityDto, {
        ...ok,
        windows: [{ weekday: 1, startMinute: 1200, endMinute: 960 }],
      }),
    ).toEqual(['windows']);
    expect(
      await errorsOf(SetViewingAvailabilityDto, { ...ok, windows: [] }),
    ).toEqual([]);
  });

  it('a booking needs a time', async () => {
    expect(
      await errorsOf(BookViewingDto, {
        scheduledAt: '2026-12-08T13:30:00.000Z',
      }),
    ).toEqual([]);
    expect(await errorsOf(BookViewingDto, { scheduledAt: 'tomorrow' })).toEqual(
      ['scheduledAt'],
    );
  });
});
