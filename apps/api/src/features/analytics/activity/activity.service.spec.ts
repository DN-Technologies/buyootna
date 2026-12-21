import { Prisma } from '@prisma/client';
import { runWithRequestId } from '../../../core/observability/request-context';
import { ActivityService, MAX_PENDING } from './activity.service';
import { addDays, isDay, kuwaitDay } from './kuwait-day';

// The rows of each INSERT, read back from the Prisma.Sql it was given
type Written = {
  day: string;
  identityId: string;
  userId: string;
  identityType: string;
  firstAt: Date;
  lastAt: Date;
  requests: number;
  platform: string | null;
  appVersion: string | null;
};
const COLUMNS = 9;
function rowsOf(sql: Prisma.Sql): Written[] {
  const v = sql.values;
  const rows: Written[] = [];
  for (let i = 0; i < v.length; i += COLUMNS) {
    const [
      day,
      identityId,
      userId,
      identityType,
      firstAt,
      lastAt,
      requests,
      platform,
      appVersion,
    ] = v.slice(i, i + COLUMNS) as [
      string,
      string,
      string,
      string,
      Date,
      Date,
      number,
      string | null,
      string | null,
    ];
    rows.push({
      day,
      identityId,
      userId,
      identityType,
      firstAt,
      lastAt,
      requests,
      platform,
      appVersion,
    });
  }
  return rows;
}

const flushPromises = () => new Promise((r) => setImmediate(r));

const persona = (n: number) => ({
  userId: `u-${n}`,
  identityId: `i-${n}`,
  identityType: 'INDIVIDUAL' as const,
});

describe('ActivityService', () => {
  let executeRaw: jest.Mock<Promise<number>, [Prisma.Sql]>;
  let service: ActivityService;
  const sqlAt = (i: number) => executeRaw.mock.calls[i][0];
  const written = () => executeRaw.mock.calls.flatMap(([sql]) => rowsOf(sql));

  beforeEach(() => {
    executeRaw = jest.fn<Promise<number>, [Prisma.Sql]>().mockResolvedValue(1);
    service = new ActivityService({ $executeRaw: executeRaw } as never);
  });

  it('writes one row on the first request of a Kuwait day, then counts in memory', async () => {
    const t = new Date('2026-12-20T09:00:00Z');
    service.record(persona(1), t);
    for (let i = 1; i <= 4; i++)
      service.record(persona(1), new Date(t.getTime() + i * 60_000));
    await flushPromises();

    expect(executeRaw).toHaveBeenCalledTimes(1);
    expect(written()).toEqual([
      expect.objectContaining({
        day: '2026-12-20',
        identityId: 'i-1',
        userId: 'u-1',
        requests: 1,
        firstAt: t,
        lastAt: t,
      }),
    ]);

    // The minute's batch carries the 4 later requests and the latest time
    await service.flush();
    expect(executeRaw).toHaveBeenCalledTimes(2);
    expect(rowsOf(sqlAt(1))).toEqual([
      expect.objectContaining({
        day: '2026-12-20',
        identityId: 'i-1',
        requests: 4,
        lastAt: new Date(t.getTime() + 4 * 60_000),
      }),
    ]);
    // Nothing left to write
    await service.flush();
    expect(executeRaw).toHaveBeenCalledTimes(2);
  });

  it('counts each persona of an account separately', async () => {
    const t = new Date('2026-12-20T09:00:00Z');
    service.record(
      { userId: 'u-1', identityId: 'i-a', identityType: 'INDIVIDUAL' },
      t,
    );
    service.record(
      { userId: 'u-1', identityId: 'i-b', identityType: 'COMPANY' },
      t,
    );
    await flushPromises();
    expect(
      written().map((r) => [r.identityId, r.userId, r.identityType]),
    ).toEqual([
      ['i-a', 'u-1', 'INDIVIDUAL'],
      ['i-b', 'u-1', 'COMPANY'],
    ]);
  });

  it('starts a new row at midnight Kuwait time (21:00 UTC), not at UTC midnight', async () => {
    // 23:59 and 00:01 in Kuwait
    service.record(persona(1), new Date('2026-12-20T20:59:00Z'));
    service.record(persona(1), new Date('2026-12-20T21:01:00Z'));
    // 02:00 Kuwait, but still Dec 20 in UTC: same Kuwait day as 00:01
    service.record(persona(1), new Date('2026-12-20T23:00:00Z'));
    await flushPromises();
    expect(written().map((r) => r.day)).toEqual(['2026-12-20', '2026-12-21']);
    await service.flush();
    expect(rowsOf(sqlAt(2))).toEqual([
      expect.objectContaining({ day: '2026-12-21', requests: 1 }),
    ]);
  });

  it("takes the platform and app version from the request's headers, never an id", async () => {
    runWithRequestId(
      'req-1',
      () => service.record(persona(1), new Date('2026-12-20T09:00:00Z')),
      { client: { platform: 'ios', appVersion: '1.7.0' } },
    );
    service.record(persona(2), new Date('2026-12-20T09:00:00Z'));
    await flushPromises();
    const rows = written();
    expect(rows[0]).toEqual(
      expect.objectContaining({ platform: 'ios', appVersion: '1.7.0' }),
    );
    expect(rows[1]).toEqual(
      expect.objectContaining({ platform: null, appVersion: null }),
    );
    // Only these nine columns are ever written: no IP, device id or model
    const sql = sqlAt(0).sql;
    expect(sql).toContain(
      '"day", "identityId", "userId", "identityType", "firstAt", "lastAt", "requests", "platform", "appVersion"',
    );
    expect(sql).not.toMatch(/ip|device/i);
  });

  it('a failing write never throws into the request, is logged, and is retried with the next batch', async () => {
    executeRaw.mockRejectedValueOnce(new Error('connection refused'));
    const warn = jest
      .spyOn(
        (service as unknown as { logger: { warn: () => void } }).logger,
        'warn',
      )
      .mockImplementation(() => undefined);
    expect(() =>
      service.record(persona(1), new Date('2026-12-20T09:00:00Z')),
    ).not.toThrow();
    await flushPromises();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('connection refused'),
    );

    await service.flush();
    expect(rowsOf(sqlAt(1))).toEqual([
      expect.objectContaining({ identityId: 'i-1', requests: 1 }),
    ]);
  });

  it('record() returns before the database answers', () => {
    executeRaw.mockReturnValue(new Promise(() => undefined)); // never settles
    const started = Date.now();
    service.record(persona(1));
    expect(Date.now() - started).toBeLessThan(50);
  });

  it('a synchronous failure inside record() is swallowed', () => {
    executeRaw.mockImplementation(() => {
      throw new Error('boom');
    });
    jest
      .spyOn(
        (service as unknown as { logger: { warn: () => void } }).logger,
        'warn',
      )
      .mockImplementation(() => undefined);
    expect(() => service.record(persona(1))).not.toThrow();
  });

  it('a failed batch keeps its numbers for the next one', async () => {
    const t = new Date('2026-12-20T09:00:00Z');
    service.record(persona(1), t);
    service.record(persona(1), t);
    await flushPromises();
    jest
      .spyOn(
        (service as unknown as { logger: { warn: () => void } }).logger,
        'warn',
      )
      .mockImplementation(() => undefined);
    executeRaw.mockRejectedValueOnce(new Error('timeout'));
    await service.flush();
    service.record(persona(1), t);
    await service.flush();
    expect(rowsOf(sqlAt(2))).toEqual([
      expect.objectContaining({ identityId: 'i-1', requests: 2 }),
    ]);
  });

  it('a persona deleted since its request is dropped without blocking the others', async () => {
    const t = new Date('2026-12-20T09:00:00Z');
    for (const n of [1, 2, 3]) {
      service.record(persona(n), t);
      service.record(persona(n), t);
    }
    await flushPromises();
    jest
      .spyOn(
        (service as unknown as { logger: { warn: () => void } }).logger,
        'warn',
      )
      .mockImplementation(() => undefined);
    const fk = new Error(
      'violates foreign key constraint "ActivityDay_identityId_fkey" (23503)',
    );
    executeRaw.mockImplementation((sql: Prisma.Sql) =>
      rowsOf(sql).some((r) => r.identityId === 'i-2')
        ? Promise.reject(fk)
        : Promise.resolve(1),
    );
    await service.flush();
    const single = executeRaw.mock.calls
      .slice(3)
      .map(([sql]) => rowsOf(sql).map((r) => r.identityId));
    // The batch of 3, then each one alone
    expect(single).toEqual([['i-1', 'i-2', 'i-3'], ['i-1'], ['i-2'], ['i-3']]);
    executeRaw.mockClear();
    await service.flush();
    expect(executeRaw).not.toHaveBeenCalled();
  });

  it('memory stays bounded during a long outage', async () => {
    jest
      .spyOn(
        (service as unknown as { logger: { warn: () => void } }).logger,
        'warn',
      )
      .mockImplementation(() => undefined);
    executeRaw.mockRejectedValue(new Error('down'));
    const t = new Date('2026-12-20T09:00:00Z');
    for (let n = 0; n < MAX_PENDING + 10; n++) service.record(persona(n), t);
    await flushPromises();
    expect(
      (service as unknown as { pending: Map<string, unknown> }).pending.size,
    ).toBe(MAX_PENDING);
  });

  it('writes the minute batch in one statement for many personas', async () => {
    const t = new Date('2026-12-20T09:00:00Z');
    for (let n = 0; n < 120; n++) {
      service.record(persona(n), t);
      service.record(persona(n), t);
    }
    await flushPromises();
    executeRaw.mockClear();
    await service.flush();
    expect(executeRaw).toHaveBeenCalledTimes(1);
    expect(rowsOf(sqlAt(0))).toHaveLength(120);
  });
});

describe('Kuwait days', () => {
  it('kuwaitDay uses UTC+3', () => {
    expect(kuwaitDay(new Date('2026-12-20T20:59:59.999Z'))).toBe('2026-12-20');
    expect(kuwaitDay(new Date('2026-12-20T21:00:00Z'))).toBe('2026-12-21');
    expect(kuwaitDay(new Date('2026-12-31T21:00:00Z'))).toBe('2027-01-01');
  });

  it('addDays and isDay', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(isDay('2026-02-28')).toBe(true);
    expect(isDay('2026-02-30')).toBe(false);
    expect(isDay('2026-2-3')).toBe(false);
  });
});
