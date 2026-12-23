/**
 * «مراجعة مقدمي الخدمة» against a REAL Postgres: the decisions and their
 * audit entries (AdminAuditEvent is append-only and hash-chained by
 * triggers), two admins deciding at once, the civil ID released on
 * refusal, and the 90-day image deletion run twice.
 *
 * Gated behind VERIFY_PROVIDERS_DB so ordinary `pnpm test` runs skip it.
 * Point it at a THROWAWAY database with the migrations applied only:
 *
 *   VERIFY_PROVIDERS_DB=postgresql://postgres:test@localhost:55433/pv \
 *     DATABASE_URL=postgresql://postgres:test@localhost:55433/pv \
 *     pnpm --filter api test -- --runTestsByPath src/features/providers/scripts/verify-provider-review.spec.ts
 */
import { ConflictException } from '@nestjs/common';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { AdminAuditLogService } from '../../admin/services/audit/admin-audit-log.service';
import { ProviderIdRetentionService } from '../review/provider-id-retention.service';
import { ProviderReviewService } from '../review/provider-review.service';

const DB_URL = process.env.VERIFY_PROVIDERS_DB;
const describeIfDb = DB_URL ? describe : describe.skip;

const DAY = 24 * 60 * 60 * 1000;

describeIfDb('provider review (real Postgres)', () => {
  let prisma: PrismaService;
  let audit: AdminAuditLogService;
  const deleted: string[] = [];
  const storage = {
    isPubliclyReadable: jest.fn().mockResolvedValue(false),
    signedMediaUrl: jest.fn().mockResolvedValue('https://s3/signed'),
    deleteKeysReporting: jest.fn((keys: string[]) => {
      deleted.push(...keys);
      return Promise.resolve({ failed: [] });
    }),
    listKeys: jest.fn(),
  };
  const notifier = { notify: jest.fn().mockResolvedValue(undefined) };
  let review: ProviderReviewService;
  let retention: ProviderIdRetentionService;
  const suffix = Date.now();
  let adminId: string;
  let n = 0;

  async function applicant(civilId: string) {
    n += 1;
    const user = await prisma.user.create({
      data: { phone: `+1${suffix}${n}`, password: 'unused' },
    });
    const identity = await prisma.identity.create({
      data: {
        userId: user.id,
        type: 'PROVIDER',
        providerData: {
          create: {
            name: `مقدم ${n}`,
            mainTrade: 'electrical',
            services: ['electrical.wiring'],
            serviceAreas: ['حولي'],
            status: 'PENDING',
            submittedAt: new Date(),
          },
        },
      },
    });
    const check = await prisma.providerIdentityCheck.create({
      data: {
        identityId: identity.id,
        civilIdNumber: civilId,
        civilIdExpiry: new Date(Date.now() + 365 * DAY),
        frontKey: `provider-id-checks/${identity.id}/f.jpg`,
        backKey: `provider-id-checks/${identity.id}/b.jpg`,
        selfieKey: `provider-id-checks/${identity.id}/s.jpg`,
        declarationAt: new Date(),
        status: 'PENDING',
      },
    });
    return { user, identity, check };
  }

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    audit = new AdminAuditLogService(prisma);
    review = new ProviderReviewService(
      prisma,
      storage as never,
      audit,
      notifier as never,
    );
    retention = new ProviderIdRetentionService(prisma, storage as never, audit);
    const admin = await prisma.user.create({
      data: {
        email: `pv-admin-${suffix}@example.com`,
        password: 'unused',
        isAdmin: true,
      },
    });
    adminId = admin.id;
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('approves once, audited; a second admin at the same moment gets 409', async () => {
    const { identity, check, user } = await applicant(`2${suffix}`.slice(0, 12));
    const results = await Promise.allSettled([
      review.approve(identity.id, adminId),
      review.approve(identity.id, adminId),
    ]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const failed = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
    expect(failed.reason).toBeInstanceOf(ConflictException);

    const data = await prisma.providerIdentityData.findUniqueOrThrow({
      where: { identityId: identity.id },
    });
    expect(data.status).toBe('APPROVED');
    const after = await prisma.providerIdentityCheck.findUniqueOrThrow({
      where: { id: check.id },
    });
    expect(after.status).toBe('APPROVED');

    const events = await prisma.adminAuditEvent.findMany({
      where: { action: 'PROVIDER_APPROVED', targetId: identity.id },
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      actorUserId: adminId,
      targetType: 'PROVIDER',
      targetUserId: user.id,
    });
    expect(events[0].hash).not.toBe('');
    const detail = await review.detail(identity.id);
    expect(detail.badge).toBe('VERIFIED');
  });

  it('every image view is in the log before its link', async () => {
    const { identity, check } = await applicant(`3${suffix}`.slice(0, 12));
    await review.imageUrl(identity.id, check.id, 'front', adminId);
    await review.imageUrl(identity.id, check.id, 'selfie', adminId);
    const views = await prisma.adminAuditEvent.findMany({
      where: { action: 'PROVIDER_ID_IMAGE_VIEWED', targetId: check.id },
      orderBy: { seq: 'asc' },
    });
    expect(views.map((v) => (v.metadata as { side: string }).side)).toEqual([
      'front',
      'selfie',
    ]);
  });

  it('asking for an ID change sends the check back; the provider can then send a new one', async () => {
    const { identity, check } = await applicant(`4${suffix}`.slice(0, 12));
    await review.requestChanges(
      identity.id,
      { issues: { selfie: 'غير واضحة', bio: 'أضف نبذة' } },
      adminId,
    );
    const data = await prisma.providerIdentityData.findUniqueOrThrow({
      where: { identityId: identity.id },
    });
    expect(data.status).toBe('CHANGES_REQUESTED');
    expect(data.reviewIssues).toEqual({ bio: 'أضف نبذة' });
    const after = await prisma.providerIdentityCheck.findUniqueOrThrow({
      where: { id: check.id },
    });
    expect(after.status).toBe('CHANGES_REQUESTED');
    expect(after.issues).toEqual({ selfie: 'غير واضحة' });
    await expect(review.approve(identity.id, adminId)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('refusing releases the civil ID for someone else and closes the check', async () => {
    const civilId = `5${suffix}`.slice(0, 12);
    const { identity, check } = await applicant(civilId);
    await review.reject(identity.id, { reason: 'الصورة لا تطابق' }, adminId);
    const after = await prisma.providerIdentityCheck.findUniqueOrThrow({
      where: { id: check.id },
    });
    expect(after.status).toBe('REJECTED');
    expect(after.reviewedAt).not.toBeNull();
    const holding = await prisma.providerIdentityCheck.count({
      where: { civilIdNumber: civilId, status: { in: ['PENDING', 'APPROVED'] } },
    });
    expect(holding).toBe(0);
  });

  it('deletes images 90 days after the decision, once, keeping the record', async () => {
    const { identity, check } = await applicant(`6${suffix}`.slice(0, 12));
    await review.reject(identity.id, { reason: 'غير مكتمل' }, adminId);
    const pending = await applicant(`7${suffix}`.slice(0, 12));

    // 89 days later: nothing yet
    const early = await retention.run(new Date(Date.now() + 89 * DAY));
    expect(
      (await prisma.providerIdentityCheck.findUniqueOrThrow({ where: { id: check.id } }))
        .frontKey,
    ).not.toBeNull();
    expect(early.checks).toBe(0);

    const later = new Date(Date.now() + 91 * DAY);
    await retention.run(later);
    const gone = await prisma.providerIdentityCheck.findUniqueOrThrow({
      where: { id: check.id },
    });
    expect(gone).toMatchObject({
      frontKey: null,
      backKey: null,
      selfieKey: null,
      status: 'REJECTED',
      civilIdNumber: check.civilIdNumber,
    });
    expect(gone.imagesDeletedAt).not.toBeNull();
    expect(deleted).toEqual(
      expect.arrayContaining([`provider-id-checks/${identity.id}/f.jpg`]),
    );

    // A second run changes nothing and logs nothing more
    const before = await prisma.adminAuditEvent.count({
      where: { action: 'PROVIDER_ID_IMAGES_DELETED', targetId: check.id },
    });
    expect(before).toBe(1);
    await retention.run(later);
    expect(
      await prisma.adminAuditEvent.count({
        where: { action: 'PROVIDER_ID_IMAGES_DELETED', targetId: check.id },
      }),
    ).toBe(1);

    // Still waiting for a decision: kept however old
    const stillPending = await prisma.providerIdentityCheck.findUniqueOrThrow({
      where: { id: pending.check.id },
    });
    expect(stillPending.frontKey).not.toBeNull();

    // The chain is intact
    const [chain] = await prisma.$queryRaw<
      { checked: bigint; firstBrokenSeq: bigint | null }[]
    >`SELECT * FROM admin_audit_verify()`;
    expect(chain.firstBrokenSeq).toBeNull();
  });
});
