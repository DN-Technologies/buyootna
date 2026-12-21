/**
 * Empirical check of «النشاط اليومي» against a REAL Postgres: the upsert from
 * two API instances, Kuwait midnight, a burst of concurrent requests, the
 * DAU / WAU / MAU SQL, retention, the cascade on account deletion, and the
 * app-build headers travelling from the middleware through passport to the
 * row over real HTTP.
 *
 * Gated behind VERIFY_ACTIVITY_DB so ordinary `pnpm test` runs (no DB) skip
 * it. Point it at a THROWAWAY database with the migrations applied only:
 *
 *   VERIFY_ACTIVITY_DB=1 DATABASE_URL=postgresql://postgres:test@127.0.0.1:55447/activity_test \
 *     pnpm --filter api test -- --runTestsByPath src/features/analytics/scripts/verify-activity-days.spec.ts
 */
import {
  Controller,
  Get,
  MiddlewareConsumer,
  Module,
  NestModule,
  UseGuards,
} from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthGuard, PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { AppVersionTracker } from '../../../core/observability/app-version-tracker.service';
import { ObservabilityMiddleware } from '../../../core/observability/observability.middleware';
import { runWithRequestId } from '../../../core/observability/request-context';
import { jwtSecret } from '../../../core/utils/jwt-secret';
import { JwtStrategy } from '../../auth/strategies/jwt.strategy';
import { AdminActivityService } from '../../admin/analytics/admin-activity.service';
import { ActivityRetentionService } from '../activity/activity-retention.service';
import { ActivityService } from '../activity/activity.service';
import { kuwaitDay } from '../activity/kuwait-day';

const describeIfDb = process.env.VERIFY_ACTIVITY_DB ? describe : describe.skip;

const at = (iso: string) => new Date(iso);
const kuwaitMidnight = (day: string) => new Date(`${day}T00:00:00+03:00`);

describeIfDb('ActivityDay (real Postgres)', () => {
  let prisma: PrismaService;
  const suffix = Date.now();
  const ids: Record<string, string> = {};

  const rows = () =>
    prisma.activityDay.findMany({
      orderBy: [{ day: 'asc' }, { identityId: 'asc' }],
    });

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.activityDay.deleteMany({});
    const user = (name: string, createdAt: Date, isAdmin = false) =>
      prisma.user.create({
        data: {
          password: 'x',
          email: `${name}-${suffix}@test.local`,
          createdAt,
          isAdmin,
        },
      });
    const ident = (
      userId: string,
      type: 'INDIVIDUAL' | 'COMPANY',
      createdAt: Date,
    ) => prisma.identity.create({ data: { userId, type, createdAt } });

    const a = await user('a', kuwaitMidnight('2026-11-01'));
    const b = await user('b', at('2026-12-21T06:00:00Z')); // Dec 21 in Kuwait
    const c = await user('c', kuwaitMidnight('2026-11-01'), true); // an admin
    const d = await user('d', kuwaitMidnight('2026-11-01'));
    ids.a = a.id;
    ids.b = b.id;
    ids.c = c.id;
    ids.d = d.id;
    ids.aInd = (
      await ident(a.id, 'INDIVIDUAL', kuwaitMidnight('2026-11-01'))
    ).id;
    ids.aCo = (await ident(a.id, 'COMPANY', kuwaitMidnight('2026-11-01'))).id;
    ids.bInd = (await ident(b.id, 'INDIVIDUAL', at('2026-12-21T06:00:00Z'))).id;
    ids.cInd = (
      await ident(c.id, 'INDIVIDUAL', kuwaitMidnight('2026-11-01'))
    ).id;
    ids.dInd = (
      await ident(d.id, 'INDIVIDUAL', kuwaitMidnight('2026-11-01'))
    ).id;
  });

  afterAll(async () => {
    await prisma.activityDay.deleteMany({});
    await prisma.user.deleteMany({
      where: { email: { endsWith: `-${suffix}@test.local` } },
    });
    await prisma.$disconnect();
  });

  it('two API instances and Kuwait midnight: one row per persona per Kuwait day', async () => {
    const one = new ActivityService(prisma);
    const two = new ActivityService(prisma);
    const aInd = {
      userId: ids.a,
      identityId: ids.aInd,
      identityType: 'INDIVIDUAL' as const,
    };
    // 23:50 and 23:55 Kuwait on Dec 20, each instance's first sighting
    one.record(aInd, at('2026-12-20T20:50:00Z'));
    two.record(aInd, at('2026-12-20T20:55:00Z'));
    one.record(aInd, at('2026-12-20T20:58:00Z'));
    one.record(
      { userId: ids.a, identityId: ids.aCo, identityType: 'COMPANY' },
      at('2026-12-20T10:00:00Z'),
    );
    one.record(
      { userId: ids.c, identityId: ids.cInd, identityType: 'INDIVIDUAL' },
      at('2026-12-20T10:00:00Z'),
    );
    // 00:05 Kuwait on Dec 21 (still Dec 20 in UTC)
    one.record(aInd, at('2026-12-20T21:05:00Z'));
    runWithRequestId(
      'r1',
      () =>
        two.record(
          { userId: ids.b, identityId: ids.bInd, identityType: 'INDIVIDUAL' },
          at('2026-12-21T07:00:00Z'),
        ),
      { client: { platform: 'android', appVersion: '1.7.0' } },
    );
    await one.flush();
    await two.flush();

    const got = (await rows()).map((r) => ({
      day: r.day.toISOString().slice(0, 10),
      who: Object.keys(ids).find((k) => ids[k] === r.identityId),
      requests: r.requests,
      firstAt: r.firstAt.toISOString(),
      lastAt: r.lastAt.toISOString(),
      platform: r.platform,
      appVersion: r.appVersion,
    }));
    expect(got).toEqual(
      expect.arrayContaining([
        {
          day: '2026-12-20',
          who: 'aInd',
          requests: 3,
          firstAt: '2026-12-20T20:50:00.000Z',
          lastAt: '2026-12-20T20:58:00.000Z',
          platform: null,
          appVersion: null,
        },
        expect.objectContaining({ day: '2026-12-20', who: 'aCo', requests: 1 }),
        expect.objectContaining({
          day: '2026-12-20',
          who: 'cInd',
          requests: 1,
        }),
        expect.objectContaining({
          day: '2026-12-21',
          who: 'aInd',
          requests: 1,
          firstAt: '2026-12-20T21:05:00.000Z',
        }),
        expect.objectContaining({
          day: '2026-12-21',
          who: 'bInd',
          requests: 1,
          platform: 'android',
          appVersion: '1.7.0',
        }),
      ]),
    );
    expect(got).toHaveLength(5);
  });

  it('a burst of 200 concurrent requests on two instances adds up exactly', async () => {
    const one = new ActivityService(prisma);
    const two = new ActivityService(prisma);
    const dInd = {
      userId: ids.d,
      identityId: ids.dInd,
      identityType: 'INDIVIDUAL' as const,
    };
    const t = at('2026-12-19T09:00:00Z');
    for (let i = 0; i < 100; i++) {
      one.record(dInd, new Date(t.getTime() + i));
      two.record(dInd, new Date(t.getTime() + i));
    }
    await Promise.all([one.flush(), two.flush()]);
    const row = await prisma.activityDay.findUnique({
      where: {
        identityId_day: {
          identityId: ids.dInd,
          day: new Date('2026-12-19T00:00:00Z'),
        },
      },
    });
    expect(row?.requests).toBe(200);
  });

  it('DAU / WAU / MAU per account and per persona, admins left out', async () => {
    // History back to Nov 22; D active on Nov 23 only (besides the burst on Dec 19)
    await prisma.activityDay.createMany({
      data: [
        {
          day: new Date('2026-11-22T00:00:00Z'),
          identityId: ids.aInd,
          userId: ids.a,
          identityType: 'INDIVIDUAL',
          firstAt: at('2026-11-22T09:00:00Z'),
          lastAt: at('2026-11-22T09:00:00Z'),
        },
        {
          day: new Date('2026-11-23T00:00:00Z'),
          identityId: ids.dInd,
          userId: ids.d,
          identityType: 'INDIVIDUAL',
          firstAt: at('2026-11-23T09:00:00Z'),
          lastAt: at('2026-11-23T09:00:00Z'),
        },
      ],
    });
    const result = await new AdminActivityService(prisma).activity(
      { from: '2026-12-19', to: '2026-12-21' },
      at('2026-12-21T12:00:00Z'),
    );
    expect(result.historyStartsOn).toBe('2026-11-22');
    const [d19, d20, d21] = result.days;
    expect(d19.accounts).toEqual(
      expect.objectContaining({ dau: 1, new: 0, returning: 1 }),
    );
    // Dec 20: A (two personas); C is an admin. MAU window Nov 23..Dec 20 has A and D
    expect(d20.accounts).toEqual({
      dau: 1,
      wau: 2,
      mau: 2,
      stickiness: 0.5,
      new: 0,
      returning: 1,
    });
    expect(d20.personas).toEqual(
      expect.objectContaining({
        dau: 2,
        wau: 3,
        mau: 3,
        byType: { INDIVIDUAL: 1, COMPANY: 1, OFFICE: 0, PROVIDER: 0 },
      }),
    );
    // Dec 21: A and B (new that day). MAU window Nov 24..Dec 21: A, B, D (Dec 19)
    expect(d21.accounts).toEqual({
      dau: 2,
      wau: 3,
      mau: 3,
      stickiness: 0.667,
      new: 1,
      returning: 1,
    });
    expect(d21.personas).toEqual(
      expect.objectContaining({ dau: 2, wau: 4, mau: 4, new: 1, returning: 1 }),
    );
    expect(d21.partialDay).toBe(true);
  });

  it('retention deletes rows older than 25 months only', async () => {
    await prisma.activityDay.createMany({
      data: ['2024-11-19', '2024-11-20'].map((day) => ({
        day: new Date(`${day}T00:00:00Z`),
        identityId: ids.dInd,
        userId: ids.d,
        identityType: 'INDIVIDUAL' as const,
        firstAt: at(`${day}T09:00:00Z`),
        lastAt: at(`${day}T09:00:00Z`),
      })),
    });
    const deleted = await new ActivityRetentionService(prisma).prune(
      at('2026-12-20T09:00:00Z'),
    );
    expect(deleted).toBe(1);
    const left = await prisma.activityDay.findMany({
      where: { day: { lt: new Date('2025-01-01T00:00:00Z') } },
    });
    expect(left.map((r) => r.day.toISOString().slice(0, 10))).toEqual([
      '2024-11-20',
    ]);
  });

  it("a deleted account's rows go with it", async () => {
    await prisma.user.delete({ where: { id: ids.b } });
    expect(await prisma.activityDay.count({ where: { userId: ids.b } })).toBe(
      0,
    );
  });

  it('over HTTP: the app headers reach the row through the middleware and passport', async () => {
    @Controller('probe')
    class ProbeController {
      @Get()
      @UseGuards(AuthGuard('jwt'))
      ok() {
        return { ok: true };
      }
    }
    @Module({
      imports: [PassportModule],
      controllers: [ProbeController],
      providers: [
        // Its own pool: closing the app ends it
        PrismaService,
        ActivityService,
        AppVersionTracker,
        JwtStrategy,
      ],
    })
    class ProbeModule implements NestModule {
      configure(consumer: MiddlewareConsumer) {
        consumer.apply(ObservabilityMiddleware).forRoutes('*');
      }
    }
    const moduleRef = await Test.createTestingModule({
      imports: [ProbeModule],
    }).compile();
    const app: INestApplication = moduleRef.createNestApplication({
      logger: false,
    });
    await app.listen(0, '127.0.0.1');
    try {
      const token = new JwtService({ secret: jwtSecret() }).sign({
        sub: ids.a,
        ident: ids.aCo,
        type: 'COMPANY',
      });
      const headers = {
        Authorization: `Bearer ${token}`,
        'X-Device-Platform': 'ios',
        'X-App-Version': '1.7.0',
        'X-Device-Id': 'should-never-be-stored',
      };
      const url = `${await app.getUrl()}/probe`;
      const first = await fetch(url, { headers });
      expect(first.status).toBe(200);
      for (let i = 0; i < 4; i++) await fetch(url, { headers });
      // Unauthenticated requests are never counted
      expect((await fetch(url)).status).toBe(401);
      await app.get(ActivityService).flush();
      const row = await prisma.activityDay.findUnique({
        where: {
          identityId_day: {
            identityId: ids.aCo,
            day: new Date(`${kuwaitDay(new Date())}T00:00:00Z`),
          },
        },
      });
      expect(row).toEqual(
        expect.objectContaining({
          requests: 5,
          platform: 'ios',
          appVersion: '1.7.0',
          identityType: 'COMPANY',
        }),
      );
      const columns = await prisma.$queryRaw<{ column_name: string }[]>`
        SELECT column_name FROM information_schema.columns WHERE table_name = 'ActivityDay' ORDER BY ordinal_position`;
      expect(columns.map((c) => c.column_name)).toEqual([
        'day',
        'identityId',
        'userId',
        'identityType',
        'firstAt',
        'lastAt',
        'requests',
        'platform',
        'appVersion',
      ]);
    } finally {
      await app.close();
    }
  });
});
