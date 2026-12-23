/**
 * The marketplace SQL against a REAL Postgres, with numbers worked out by
 * hand. Gated behind VERIFY_MARKETPLACE_DB so ordinary `pnpm test` skips
 * it. Point it at a THROWAWAY database with the migrations applied, never
 * a real one (it truncates tables):
 *
 *   VERIFY_MARKETPLACE_DB=postgresql://postgres:test@127.0.0.1:55543/admmkt \
 *     pnpm --filter api test -- --runTestsByPath src/features/admin/analytics/marketplace/verify-marketplace.db.spec.ts
 */
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { AdminMarketplaceService } from './admin-marketplace.service';

const DB_URL = process.env.VERIFY_MARKETPLACE_DB;
const describeIfDb = DB_URL ? describe : describe.skip;
jest.setTimeout(120_000);

// Tuesday 2026-12-22, 12:00 Kuwait. Range 12-20…12-22, before 12-17…12-19
const NOW = new Date('2026-12-22T09:00:00Z');
const RANGE = { from: '2026-12-20', to: '2026-12-22' };

const kuwaitAt = (day: string, hour: number, minute = 0) =>
  new Date(
    Date.parse(`${day}T00:00:00Z`) + (hour - 3) * 3600_000 + minute * 60_000,
  );

describeIfDb('admin marketplace (real Postgres)', () => {
  let prisma: PrismaService;
  let service: AdminMarketplaceService;
  const ids: Record<string, string> = {};

  beforeAll(async () => {
    // Only ever the throwaway database named by VERIFY_MARKETPLACE_DB
    process.env.DATABASE_URL = DB_URL;
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRawUnsafe(
      'TRUNCATE "MetricDaily", "Message", "Conversation", "RequestOffer", "CompanyRequest", "AlertMatch", "Alert", "Favorite", "ListingPriceChange", "ListingClosing", "Property", "Area", "Governorate", "Identity", "User" CASCADE',
    );
    service = new AdminMarketplaceService(prisma);

    const g1 = await prisma.governorate.create({ data: { name: 'العاصمة' } });
    const g2 = await prisma.governorate.create({ data: { name: 'حولي' } });
    const a1 = await prisma.area.create({
      data: { name: 'الشرق', governorateId: g1.id },
    });
    const a2 = await prisma.area.create({
      data: { name: 'السالمية', governorateId: g2.id },
    });
    Object.assign(ids, { g1: g1.id, g2: g2.id, a1: a1.id, a2: a2.id });

    const mk = async (key: string, isAdmin = false) => {
      const user = await prisma.user.create({
        data: { password: 'x', email: `${key}@t.local`, isAdmin },
      });
      const identity = await prisma.identity.create({
        data: { userId: user.id, type: 'INDIVIDUAL' },
      });
      return identity;
    };
    const owner = await mk('owner');
    const buyer = await mk('buyer');
    const admin = await mk('admin', true);
    const company = await prisma.identity.create({
      data: { userId: owner.userId, type: 'COMPANY' },
    });

    let ref = 1000;
    const ad = async (
      key: string,
      data: {
        type: 'SALE' | 'RENT';
        category: 'APARTMENT' | 'VILLA' | 'LAND' | 'HOUSE';
        status: 'ACTIVE' | 'CLOSED';
        publishedAt: Date;
        governorateId?: string;
        areaId?: string;
        views?: number;
        isHidden?: boolean;
        identityId?: string;
      },
    ) => {
      const p = await prisma.property.create({
        data: {
          referenceNumber: ref++,
          location: 'x',
          description: 'x',
          images: [],
          identityId: owner.id,
          ...data,
        },
      });
      ids[key] = p.id;
      return p;
    };
    const p1 = await ad('P1', {
      type: 'SALE',
      category: 'APARTMENT',
      status: 'ACTIVE',
      publishedAt: kuwaitAt('2026-12-21', 10),
      governorateId: g1.id,
      areaId: a1.id,
      views: 10,
    });
    // 23:30 Kuwait on 12-20 is 20:30 UTC: the 20th
    const p2 = await ad('P2', {
      type: 'RENT',
      category: 'VILLA',
      status: 'ACTIVE',
      publishedAt: kuwaitAt('2026-12-20', 23, 30),
      governorateId: g2.id,
      areaId: a2.id,
      views: 5,
    });
    const p3 = await ad('P3', {
      type: 'SALE',
      category: 'LAND',
      status: 'CLOSED',
      publishedAt: kuwaitAt('2026-12-02', 10),
      governorateId: g1.id,
      areaId: a1.id,
    });
    const p4 = await ad('P4', {
      type: 'RENT',
      category: 'APARTMENT',
      status: 'CLOSED',
      publishedAt: kuwaitAt('2026-12-10', 12),
      governorateId: g2.id,
      areaId: a2.id,
    });
    const p5 = await ad('P5', {
      type: 'SALE',
      category: 'HOUSE',
      status: 'CLOSED',
      publishedAt: kuwaitAt('2026-11-20', 12),
      governorateId: g1.id,
      areaId: a1.id,
    });
    // Hidden: published, not live
    await ad('P6', {
      type: 'SALE',
      category: 'HOUSE',
      status: 'ACTIVE',
      isHidden: true,
      publishedAt: kuwaitAt('2026-12-21', 9),
      governorateId: g1.id,
      areaId: a1.id,
    });
    // The admin's own ad: left out everywhere
    const p7 = await ad('P7', {
      type: 'SALE',
      category: 'HOUSE',
      status: 'ACTIVE',
      identityId: admin.id,
      publishedAt: kuwaitAt('2026-12-21', 9),
      governorateId: g1.id,
      areaId: a1.id,
      views: 99,
    });
    // No place set
    const p8 = await ad('P8', {
      type: 'SALE',
      category: 'HOUSE',
      status: 'ACTIVE',
      publishedAt: kuwaitAt('2026-11-01', 9),
    });

    await prisma.listingClosing.createMany({
      data: [
        {
          propertyId: p3.id,
          reason: 'SOLD',
          closedAt: kuwaitAt('2026-12-21', 12),
        },
        {
          propertyId: p4.id,
          reason: 'RENTED',
          closedAt: kuwaitAt('2026-12-18', 12),
        },
        {
          propertyId: p5.id,
          reason: 'OTHER',
          closedAt: kuwaitAt('2026-12-22', 8),
        },
      ],
    });
    await prisma.listingPriceChange.createMany({
      data: [
        {
          propertyId: p1.id,
          oldPrice: 1000,
          newPrice: 900,
          changedAt: kuwaitAt('2026-12-21', 11),
        },
        {
          propertyId: p1.id,
          oldPrice: 900,
          newPrice: 950,
          changedAt: kuwaitAt('2026-12-21', 15),
        },
        {
          propertyId: p2.id,
          oldPrice: 500,
          newPrice: 450,
          changedAt: kuwaitAt('2026-12-19', 15),
        },
        {
          propertyId: p7.id,
          oldPrice: 500,
          newPrice: 1,
          changedAt: kuwaitAt('2026-12-21', 15),
        },
      ],
    });
    await prisma.favorite.createMany({
      data: [
        {
          identityId: buyer.id,
          propertyId: p1.id,
          createdAt: kuwaitAt('2026-12-21', 9),
        },
        {
          identityId: buyer.id,
          propertyId: p2.id,
          createdAt: kuwaitAt('2026-12-22', 9),
        },
        {
          identityId: admin.id,
          propertyId: p1.id,
          createdAt: kuwaitAt('2026-12-21', 9),
        },
        {
          identityId: buyer.id,
          propertyId: p8.id,
          createdAt: kuwaitAt('2026-12-18', 9),
        },
      ],
    });
    const alert = await prisma.alert.create({
      data: {
        identityId: buyer.id,
        type: 'PROPERTIES',
        governorateId: g1.id,
        createdAt: kuwaitAt('2026-12-21', 9),
      },
    });
    await prisma.alert.create({
      data: {
        identityId: buyer.id,
        type: 'PROPERTIES',
        governorateId: g1.id,
        isActive: false,
        createdAt: kuwaitAt('2026-12-15', 9),
      },
    });
    await prisma.alertMatch.create({
      data: {
        alertId: alert.id,
        propertyId: p1.id,
        createdAt: kuwaitAt('2026-12-21', 10),
      },
    });

    const req = (title: string, at: Date, extra: object = {}) =>
      prisma.companyRequest.create({
        data: {
          clientIdentityId: buyer.id,
          title,
          location: 'x',
          description: 'x',
          createdAt: at,
          ...extra,
        },
      });
    const r1 = await req('R1', kuwaitAt('2026-12-20', 10), {
      status: 'ACCEPTED',
      acceptedByIdentityId: company.id,
      completedAt: kuwaitAt('2026-12-22', 8),
    });
    await req('R2', kuwaitAt('2026-12-21', 10));
    const r3 = await req('R3', kuwaitAt('2026-12-18', 10));
    await prisma.requestOffer.createMany({
      data: [
        {
          requestId: r1.id,
          providerIdentityId: company.id,
          status: 'ACCEPTED',
          createdAt: kuwaitAt('2026-12-20', 13),
        },
        {
          requestId: r3.id,
          providerIdentityId: company.id,
          createdAt: kuwaitAt('2026-12-19', 10),
        },
      ],
    });

    const chat = async (
      propertyId: string,
      by: string,
      withMessage: boolean,
    ) => {
      const c = await prisma.conversation.create({
        data: {
          propertyId,
          startedByIdentityId: by,
          createdAt: kuwaitAt('2026-12-21', 14),
        },
      });
      if (withMessage)
        await prisma.message.create({
          data: {
            conversationId: c.id,
            senderIdentityId: by,
            content: 'مرحبا',
          },
        });
    };
    await chat(p1.id, buyer.id, true);
    await chat(p2.id, buyer.id, false);
    await chat(p1.id, admin.id, true);

    await prisma.metricDaily.createMany({
      data: [
        {
          metric: 'listings.live',
          day: new Date('2026-12-20T00:00:00Z'),
          value: 5,
        },
        {
          metric: 'listings.live',
          day: new Date('2026-12-20T00:00:00Z'),
          dimKey: 'type',
          dimValue: 'SALE',
          value: 3,
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('counts supply, demand and requests by Kuwait day', async () => {
    const out = await service.marketplace(RANGE, NOW);
    expect(out.excludedAccounts).toBe(1);
    const s = out.supply;
    expect(s.liveNow).toBe(3);
    expect(s.liveByType).toEqual([
      { key: 'SALE', value: 2 },
      { key: 'RENT', value: 1 },
    ]);
    expect(s.published).toEqual({ current: 3, previous: 0, changePct: null });
    expect(s.closings).toEqual({ current: 2, previous: 1, changePct: 100 });
    expect(s.deals).toEqual({ current: 1, previous: 1, changePct: 0 });
    expect(s.closingsByReason.SOLD.current).toBe(1);
    expect(s.closingsByReason.OTHER.current).toBe(1);
    expect(s.closingsByReason.RENTED.previous).toBe(1);
    // 12-02 10:00 → 12-21 12:00 is 19 days 2 hours; 12-10 → 12-18 is 8
    expect(s.medianDaysToClose).toEqual({ current: 19.1, previous: 8 });
    expect(s.priceDrops).toEqual({ current: 1, previous: 1, changePct: 0 });
    expect(s.priceDropListings).toBe(1);

    expect(out.demand).toMatchObject({
      favorites: { current: 2, previous: 1 },
      alertsCreated: { current: 1, previous: 0, changePct: null },
      alertsActive: 1,
      alertMatches: { current: 1, previous: 0 },
      searches: null,
    });
    expect(out.requests).toEqual({
      created: { current: 2, previous: 1, changePct: 100 },
      withOffer: 1,
      accepted: 1,
      completed: 1,
      offersSent: { current: 1, previous: 1, changePct: 0 },
      medianHoursToFirstOffer: 3,
    });
    expect(
      out.days.map((d) => [d.day, d.published, d.closings, d.live]),
    ).toEqual([
      ['2026-12-20', 1, 0, 5],
      ['2026-12-21', 2, 1, null],
      ['2026-12-22', 0, 1, null],
    ]);
  });

  it('builds the places table per governorate and per area', async () => {
    const gov = await service.marketplace(RANGE, NOW);
    expect(
      gov.places.rows.map((r) => [
        r.name,
        r.live,
        r.published,
        r.views,
        r.chats,
        r.closings,
      ]),
    ).toEqual([
      ['العاصمة', 1, 2, 10, 1, 2],
      ['حولي', 1, 1, 5, 0, 0],
      [null, 1, 0, 0, 0, 0],
    ]);
    const area = await service.marketplace(
      { ...RANGE, places: 'area', governorateId: ids.g2 },
      NOW,
    );
    expect(area.places).toEqual({
      level: 'area',
      governorateId: ids.g2,
      rows: [
        {
          id: ids.a2,
          name: 'السالمية',
          governorate: 'حولي',
          live: 1,
          published: 1,
          views: 5,
          chats: 0,
          closings: 0,
        },
      ],
    });
  });
});
