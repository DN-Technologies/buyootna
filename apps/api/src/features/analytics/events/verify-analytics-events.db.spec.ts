/**
 * Product events against a REAL partitioned Postgres table: a batch lands
 * in its month's partition, retries are ignored, bad events are reported
 * and the rest kept, nothing is stored while the flag is off, the first
 * account an install signs in to keeps it, a skewed phone clock uses the
 * server's day, deleting an account deletes its events, and the partition
 * job makes, drops and rescues months. Gated behind VERIFY_ANALYTICS_DB;
 * THROWAWAY database only (it truncates and drops partitions):
 *
 *   VERIFY_ANALYTICS_DB=postgresql://postgres:test@127.0.0.1:55550/anev \
 *     pnpm --filter api test -- --runTestsByPath src/features/analytics/events/verify-analytics-events.db.spec.ts
 */
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { AnalyticsEventsService } from './analytics-events.service';
import { AnalyticsPartitionsService } from './analytics-partitions.service';
import { ServerEventsService } from './server-events.service';

const DB_URL = process.env.VERIFY_ANALYTICS_DB;
const describeIfDb = DB_URL ? describe : describe.skip;
jest.setTimeout(120_000);

const U1 = 'a3000000-0000-4000-8000-000000000001';
const U2 = 'a3000000-0000-4000-8000-000000000002';
const NOW = new Date('2026-12-23T10:00:00Z');

describeIfDb('analytics events (real Postgres)', () => {
  let prisma: PrismaService;
  let events: AnalyticsEventsService;
  let partitions: AnalyticsPartitionsService;
  let flagOn = true;

  const ev = (
    name: string,
    props: unknown,
    occurredAt = NOW.toISOString(),
    eventId = randomUUID(),
  ) => ({
    eventId,
    name,
    props,
    occurredAt,
    sessionId: randomUUID(),
  });
  const where = async (eventId: string) =>
    (
      await prisma.$queryRaw<{ part: string }[]>`
        SELECT tableoid::regclass::text AS part FROM "AnalyticsEvent" WHERE "eventId" = ${eventId}`
    )[0]?.part;

  beforeAll(async () => {
    process.env.DATABASE_URL = DB_URL;
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRawUnsafe(
      `TRUNCATE "AnalyticsEvent", "AnonLink", "User" CASCADE`,
    );
    await prisma.user.createMany({
      data: [
        { id: U1, password: 'x', name: 'One' },
        { id: U2, password: 'x', name: 'Two' },
      ],
    });
    events = new AnalyticsEventsService(prisma, {
      isEnabled: () => Promise.resolve(flagOn),
    } as never);
    partitions = new AnalyticsPartitionsService(prisma);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('stores good events in their month, reports bad ones, ignores retries', async () => {
    const anonId = randomUUID();
    const good = ev('listing_contact_tapped', {
      propertyId: randomUUID(),
      channel: 'call',
    });
    const batch = {
      anonId,
      platform: 'ios',
      appVersion: '1.8.0',
      events: [
        good,
        ev('message_sent', { text: 'secret' }),
        ev('app_opened', { coldStart: true }),
        { nope: 1 },
      ],
    };
    const first = await events.ingest(
      { userId: U1, identityType: 'INDIVIDUAL' },
      batch,
      NOW,
    );
    expect(first).toEqual({
      accepted: 2,
      enabled: true,
      rejected: [
        { index: 1, reason: 'unknown_event' },
        { index: 3, reason: 'bad_event_id' },
      ],
    });
    // The same batch again (a retry): nothing new
    await events.ingest({ userId: U1 }, batch, NOW);
    expect(await prisma.analyticsEvent.count()).toBe(2);
    expect(await where(good.eventId)).toBe('"AnalyticsEvent_p2026_12"');
    const row = await prisma.analyticsEvent.findFirstOrThrow({
      where: { eventId: good.eventId },
    });
    expect(row).toMatchObject({
      userId: U1,
      platform: 'ios',
      appVersion: '1.8.0',
      identityType: 'INDIVIDUAL',
    });
    expect(
      JSON.stringify(await prisma.analyticsEvent.findMany()),
    ).not.toContain('secret');
  });

  it('uses the Kuwait day, and the server day when the clock is far off', async () => {
    const late = ev('app_opened', { coldStart: false }, '2026-12-31T22:00:00Z');
    const skewed = ev(
      'app_opened',
      { coldStart: false },
      '2030-01-01T00:00:00Z',
    );
    await events.ingest(
      {},
      { anonId: randomUUID(), events: [late, skewed] },
      new Date('2026-12-31T23:00:00Z'),
    );
    const rows = await prisma.analyticsEvent.findMany({
      where: { eventId: { in: [late.eventId, skewed.eventId] } },
    });
    const byId = new Map(rows.map((r) => [r.eventId, r]));
    // 22:00 UTC on 31 Dec is 1 January in Kuwait
    expect(byId.get(late.eventId)?.day.toISOString().slice(0, 10)).toBe(
      '2027-01-01',
    );
    expect(await where(late.eventId)).toBe('"AnalyticsEvent_p2027_01"');
    expect(byId.get(skewed.eventId)?.occurredAt.toISOString()).toBe(
      '2026-12-31T23:00:00.000Z',
    );
  });

  it('stores nothing while the flag is off', async () => {
    flagOn = false;
    const before = await prisma.analyticsEvent.count();
    await expect(
      events.ingest(
        {},
        {
          anonId: randomUUID(),
          events: [ev('app_opened', { coldStart: true })],
        },
        NOW,
      ),
    ).resolves.toEqual({ accepted: 0, rejected: [], enabled: false });
    expect(await prisma.analyticsEvent.count()).toBe(before);
    flagOn = true;
  });

  it('links an install to the first account only', async () => {
    const anonId = randomUUID();
    await events.ingest(
      {},
      { anonId, events: [ev('app_opened', { coldStart: true })] },
      NOW,
    );
    expect(await prisma.anonLink.count({ where: { anonId } })).toBe(0);
    await events.ingest({ userId: U1 }, { anonId, events: [] }, NOW);
    await events.ingest({ userId: U2 }, { anonId, events: [] }, NOW);
    expect(
      await prisma.anonLink.findUnique({ where: { anonId } }),
    ).toMatchObject({ userId: U1 });
  });

  it('deletes an account’s events and links with the account', async () => {
    await prisma.user.delete({ where: { id: U1 } });
    expect(await prisma.analyticsEvent.count({ where: { userId: U1 } })).toBe(
      0,
    );
    expect(await prisma.anonLink.count({ where: { userId: U1 } })).toBe(0);
    // Its anonymous events stay, with no account
    expect(
      await prisma.analyticsEvent.count({ where: { userId: null } }),
    ).toBeGreaterThan(0);
  });

  it('refuses more than 30 batches a minute from one caller', async () => {
    const anonId = randomUUID();
    for (let i = 0; i < 30; i++)
      await events.ingest({}, { anonId, events: [] }, NOW);
    await expect(
      events.ingest({}, { anonId, events: [] }, NOW),
    ).rejects.toThrow('حاول بعد دقيقة');
  });

  it('makes months ahead, moves early rows out of the default, drops old months', async () => {
    // A row for May 2027 arrives before its partition exists: the default keeps it
    const early = ev('app_opened', { coldStart: true }, '2027-05-10T10:00:00Z');
    await events.ingest(
      {},
      { anonId: randomUUID(), events: [early] },
      new Date('2027-05-10T10:00:00Z'),
    );
    expect(await where(early.eventId)).toBe('"AnalyticsEvent_default"');

    // An old month to drop
    await prisma.$executeRawUnsafe(
      `CREATE TABLE "AnalyticsEvent_p2026_03" PARTITION OF "AnalyticsEvent" FOR VALUES FROM ('2026-03-01') TO ('2026-04-01')`,
    );
    const changed = await partitions.maintain(new Date('2027-05-10T10:00:00Z'));
    const names = await partitions.partitions();
    expect(names).toEqual(
      expect.arrayContaining([
        'AnalyticsEvent_p2027_05',
        'AnalyticsEvent_p2027_06',
        'AnalyticsEvent_p2027_07',
      ]),
    );
    expect(names).not.toContain('AnalyticsEvent_p2026_03');
    // Dec 2026 is within 13 months of May 2027
    expect(names).toContain('AnalyticsEvent_p2026_12');
    expect(changed).toBe(4);
    expect(await where(early.eventId)).toBe('"AnalyticsEvent_p2027_05"');

    // A second run changes nothing
    await expect(
      partitions.maintain(new Date('2027-05-10T10:00:00Z')),
    ).resolves.toBe(0);
  });

  it('server events: no anonId, once per key per day, across restarts too', async () => {
    const flags = { isEnabled: () => Promise.resolve(true) } as never;
    const now = new Date('2027-05-10T10:00:00Z');
    const propertyId = randomUUID();
    const first = new ServerEventsService(prisma, flags);
    const view = (s: ServerEventsService, at = now) =>
      s.record(
        'listing_viewed',
        { propertyId },
        { userId: U2 },
        { onceKey: `i|${propertyId}`, now: at },
      );
    view(first);
    view(first);
    await first.settled();
    // Another API process has no memory of the key: the table refuses it
    const second = new ServerEventsService(prisma, flags);
    view(second);
    // An account deleted meanwhile, or never existing, fails nothing
    second.record('push_sent', { type: 'PUSH', count: 2 }, {}, { now });
    await second.settled();
    const rows = await prisma.analyticsEvent.findMany({
      where: { name: { in: ['listing_viewed', 'push_sent'] } },
      orderBy: { name: 'asc' },
    });
    expect(rows.map((r) => [r.name, r.anonId, r.userId])).toEqual([
      ['listing_viewed', null, U2],
      ['push_sent', null, null],
    ]);
    expect(await where(rows[0].eventId)).toBe('"AnalyticsEvent_p2027_05"');
    // The next Kuwait day is a new view
    view(second, new Date('2027-05-11T10:00:00Z'));
    await second.settled();
    expect(
      await prisma.analyticsEvent.count({ where: { name: 'listing_viewed' } }),
    ).toBe(2);
  });
});
