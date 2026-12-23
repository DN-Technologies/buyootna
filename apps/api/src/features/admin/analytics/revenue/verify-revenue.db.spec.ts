/**
 * «الإيرادات» against a REAL Postgres with hand-counted invoices, and the
 * plan's acceptance test: the totals equal «الاشتراكات والفواتير»
 * (AdminBillingListService.getInvoices). Gated behind VERIFY_REVENUE_DB so
 * ordinary `pnpm test` skips it. THROWAWAY database only (it truncates):
 *
 *   VERIFY_REVENUE_DB=postgresql://postgres:test@127.0.0.1:55545/admrev \
 *     pnpm --filter api test -- --runTestsByPath src/features/admin/analytics/revenue/verify-revenue.db.spec.ts
 */
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { AdminBillingListService } from '../../services/billing/admin-billing-list.service';
import { AdminRevenueService } from './admin-revenue.service';

const DB_URL = process.env.VERIFY_REVENUE_DB;
const describeIfDb = DB_URL ? describe : describe.skip;
jest.setTimeout(120_000);

// Range 2026-12-01…12-22 (22 days); before it 11-09…11-30
const NOW = new Date('2026-12-22T12:00:00Z');
const RANGE = { from: '2026-12-01', to: '2026-12-22' };
const kuwaitAt = (day: string, hour: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + (hour - 3) * 3600_000);

describeIfDb('admin revenue (real Postgres)', () => {
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.DATABASE_URL = DB_URL;
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRawUnsafe(
      `TRUNCATE "Invoice", "DiscountCode", "CompanySubscription", "CompanyPlan", "FeaturePackage", "UserPlanSlot", "Identity", "User" CASCADE`,
    );

    const identity = async (
      key: string,
      type: 'INDIVIDUAL' | 'COMPANY',
      admin = false,
    ) => {
      const u = await prisma.user.create({
        data: { password: 'x', email: `${key}@t.local`, isAdmin: admin },
      });
      return prisma.identity.create({ data: { userId: u.id, type } });
    };
    const ali = await identity('ali', 'INDIVIDUAL');
    const sara = await identity('sara', 'INDIVIDUAL');
    const co1 = await identity('co1', 'COMPANY');
    const co2 = await identity('co2', 'COMPANY');
    const staff = await identity('staff', 'INDIVIDUAL', true);

    const plan = await prisma.companyPlan.create({
      data: {
        slug: 'quarterly',
        name: 'ثلاث شهور',
        durationMonths: 3,
        price: 90,
      },
    });
    const feature = await prisma.featurePackage.create({
      data: { label: 'أسبوع', durationDays: 7, price: 5 },
    });
    const code = await prisma.discountCode.create({
      data: { code: 'EID10', type: 'PERCENT', value: 10 },
    });

    let n = 1;
    const inv = (data: object) =>
      prisma.invoice.create({
        data: { invoiceNo: `INV-${n++}`, planName: 'الفضية', ...data } as never,
      });
    // In range: ali 20 (silver) + 9 (silver, EID10 −1), sara 5 (feature),
    // co1 90 (company plan); staff 50 (internal); the Kuwait day of
    // 12-01 00:30 is 12-01 (UTC 11-30)
    await inv({
      identityId: ali.id,
      amount: 20,
      status: 'PAID',
      paidAt: kuwaitAt('2026-12-01', 0.5),
    });
    await inv({
      identityId: ali.id,
      amount: 9,
      originalAmount: 10,
      discountAmount: 1,
      discountCodeId: code.id,
      status: 'PAID',
      paidAt: kuwaitAt('2026-12-10', 12),
    });
    await inv({
      identityId: sara.id,
      planName: 'تمييز أسبوع',
      featurePackageId: feature.id,
      amount: 5.125,
      status: 'PAID',
      paidAt: kuwaitAt('2026-12-15', 9),
    });
    await inv({
      identityId: co1.id,
      planName: 'ثلاث شهور',
      companyPlanId: plan.id,
      amount: 90,
      status: 'PAID',
      paidAt: kuwaitAt('2026-12-20', 9),
    });
    await inv({
      identityId: staff.id,
      amount: 50,
      status: 'PAID',
      paidAt: kuwaitAt('2026-12-05', 9),
    });
    // Previous period: sara 20; just before it (not counted anywhere but all time)
    await inv({
      identityId: sara.id,
      amount: 20,
      status: 'PAID',
      paidAt: kuwaitAt('2026-11-30', 23),
    });
    await inv({
      identityId: sara.id,
      amount: 7,
      status: 'PAID',
      paidAt: kuwaitAt('2026-06-03', 9),
    });
    // Unpaid, never revenue
    await inv({ identityId: ali.id, amount: 20, status: 'PENDING' });
    await inv({ identityId: co2.id, amount: 90, status: 'OVERDUE' });
    await inv({ identityId: sara.id, amount: 5, status: 'CANCELLED' });

    // co1: trial 12-02, bought on 12-20 (18 days); co2: trial 12-05, no plan
    await prisma.companySubscription.createMany({
      data: [
        {
          identityId: co1.id,
          kind: 'TRIAL',
          startsAt: kuwaitAt('2026-12-02', 10),
          endsAt: kuwaitAt('2026-12-16', 10),
        },
        {
          identityId: co1.id,
          kind: 'PAID',
          companyPlanId: plan.id,
          startsAt: kuwaitAt('2026-12-20', 10),
          endsAt: kuwaitAt('2027-01-10', 10),
          createdAt: kuwaitAt('2026-12-20', 10),
        },
        {
          identityId: co2.id,
          kind: 'TRIAL',
          startsAt: kuwaitAt('2026-12-15', 10),
          endsAt: kuwaitAt('2026-12-29', 10),
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('counts revenue by Kuwait day, product, plan, month, code and trial', async () => {
    const out = await new AdminRevenueService(prisma).revenue(RANGE, NOW);
    expect(out.kpis).toEqual({
      revenue: { current: 174.125, previous: 20, changePct: 770.6 },
      paidInvoices: { current: 5, previous: 1 },
      payingAccounts: { current: 4, previous: 1 },
      averageInvoice: { current: 34.825, previous: 20 },
      discountGiven: { current: 1, previous: 0 },
    });
    expect(out.byProduct).toEqual({
      AD_PLAN: { amount: 79, count: 3 },
      FEATURE_AD: { amount: 5.125, count: 1 },
      COMPANY_PLAN: { amount: 90, count: 1 },
    });
    expect(out.byPlan[0]).toEqual({
      planName: 'ثلاث شهور',
      product: 'COMPANY_PLAN',
      amount: 90,
      count: 1,
    });
    expect(out.months).toHaveLength(12);
    expect(out.months[0].month).toBe('2026-01');
    expect(out.months.find((m) => m.month === '2026-06')).toMatchObject({
      AD_PLAN: 7,
      total: 7,
    });
    expect(out.months.find((m) => m.month === '2026-11')).toMatchObject({
      total: 20,
    });
    expect(out.months.at(-1)).toEqual({
      month: '2026-12',
      AD_PLAN: 79,
      FEATURE_AD: 5.125,
      COMPANY_PLAN: 90,
      total: 174.125,
    });
    expect(out.discounts).toEqual([
      { code: 'EID10', uses: 1, discountGiven: 1, revenue: 9 },
    ]);
    expect(out.trials).toEqual({
      current: { started: 2, converted: 1, rate: 0.5 },
      previous: { started: 0, converted: 0, rate: null },
      medianDaysToPaid: 18,
    });
    expect(out.subscriptions).toEqual({
      companyPaidActive: 1,
      companyPaidExpiring30d: 1,
      companyTrialsActive: 1,
      adSlotsActive: 0,
    });
  });

  it('has the same totals as «الاشتراكات والفواتير», and can leave out internal accounts', async () => {
    const billing = await new AdminBillingListService(prisma).getInvoices({});
    const out = await new AdminRevenueService(prisma).revenue(RANGE, NOW);
    expect(out.allTime).toEqual({
      revenuePaid: billing.metrics.revenuePaid,
      total: billing.metrics.total,
      paid: billing.metrics.paid,
      pending: billing.metrics.pending,
      cancelled: billing.metrics.cancelled,
      unpaid: {
        pending: { amount: 20, count: 1 },
        overdue: { amount: 90, count: 1 },
      },
    });
    expect(billing.metrics.revenuePaid).toBe(201.125);
    // A range covering every payment adds up to /billing's paid revenue
    const all = await new AdminRevenueService(prisma).revenue(
      { from: '2026-01-01', to: '2026-12-22' },
      NOW,
    );
    expect(all.kpis.revenue.current).toBe(billing.metrics.revenuePaid);
    expect(all.months.reduce((s, m) => s + m.total, 0)).toBe(
      billing.metrics.revenuePaid,
    );

    const real = await new AdminRevenueService(prisma).revenue(
      { ...RANGE, excludeInternal: true },
      NOW,
    );
    expect(real.kpis.revenue.current).toBe(124.125);
    expect(real.byProduct.AD_PLAN).toEqual({ amount: 29, count: 2 });
    // All time is never filtered
    expect(real.allTime.revenuePaid).toBe(201.125);
  });
});
