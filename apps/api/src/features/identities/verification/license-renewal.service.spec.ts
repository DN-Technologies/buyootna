import { PrismaService } from 'src/core/prisma/prisma.service';
import { LicenseRenewalService } from './license-renewal.service';
import { VerificationNotifierService } from './verification-notifier.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { makeFlags, makePrisma, request } from './verification.test-utils';

describe('LicenseRenewalService («جدّد رخصة شركتك»)', () => {
  const now = new Date('2027-03-01T10:00:00Z');
  let prisma: ReturnType<typeof makePrisma>;
  let notifier: { notify: jest.Mock };
  let flags: ReturnType<typeof makeFlags>;
  let job: LicenseRenewalService;

  beforeEach(() => {
    prisma = makePrisma();
    notifier = { notify: jest.fn().mockResolvedValue(undefined) };
    flags = makeFlags();
    job = new LicenseRenewalService(
      prisma as unknown as PrismaService,
      notifier as unknown as VerificationNotifierService,
      flags as unknown as FeatureFlagsService,
    );
  });

  it('asks only verified, unreminded licences expiring within 30 days', async () => {
    await job.remindExpiring(now);
    const where = {
      isVerified: true,
      licenseExpiresAt: { lte: new Date('2027-03-31T10:00:00Z') },
      licenseRenewalNotifiedAt: null,
    };
    expect(prisma.companyIdentityData.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );
    expect(prisma.officeIdentityData.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );
  });

  it('reminds a company and an office once, in their own words', async () => {
    prisma.companyIdentityData.findMany.mockResolvedValue([
      { identityId: 'company-1', identity: { userId: 'user-1' } },
    ]);
    prisma.officeIdentityData.findMany.mockResolvedValue([
      { identityId: 'office-1', identity: { userId: 'user-2' } },
    ]);

    expect(await job.remindExpiring(now)).toBe(2);

    // Marked before it is sent, so a second run can't send it again
    expect(prisma.companyIdentityData.updateMany.mock.calls[0]).toMatchObject([
      {
        where: { identityId: 'company-1', licenseRenewalNotifiedAt: null },
        data: { licenseRenewalNotifiedAt: now },
      },
    ]);
    expect(notifier.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        identityId: 'company-1',
        identityType: 'COMPANY',
        type: 'IDENTITY_LICENSE_EXPIRING',
        event: 'license-expiring',
        title: 'جدّد رخصة شركتك للحفاظ على التوثيق',
      }),
    );
    expect(notifier.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        identityId: 'office-1',
        identityType: 'OFFICE',
        title: 'جدّد رخصة مكتبك للحفاظ على التوثيق',
      }),
    );
  });

  it('skips one already marked by another run', async () => {
    prisma.companyIdentityData.findMany.mockResolvedValue([
      { identityId: 'company-1', identity: { userId: 'user-1' } },
    ]);
    prisma.companyIdentityData.updateMany.mockResolvedValue({ count: 0 });

    expect(await job.remindExpiring(now)).toBe(0);
    expect(notifier.notify).not.toHaveBeenCalled();
  });

  it('skips one whose renewal is already sent', async () => {
    prisma.companyIdentityData.findMany.mockResolvedValue([
      { identityId: 'company-1', identity: { userId: 'user-1' } },
    ]);
    prisma.companyVerificationRequest.findFirst.mockResolvedValue(
      request({ kind: 'RENEWAL' }),
    );

    expect(await job.remindExpiring(now)).toBe(0);
    expect(prisma.companyIdentityData.updateMany).not.toHaveBeenCalled();
  });

  // Production has real accounts: nothing goes out until the flag is on
  it('sends nothing, and marks nothing, while the flag is off for the user', async () => {
    flags.isEnabled.mockResolvedValue(false);
    prisma.companyIdentityData.findMany.mockResolvedValue([
      { identityId: 'company-1', identity: { userId: 'user-1' } },
    ]);

    expect(await job.remindExpiring(now)).toBe(0);
    expect(flags.isEnabled).toHaveBeenCalledWith('license-renewal', 'user-1');
    expect(prisma.companyIdentityData.updateMany).not.toHaveBeenCalled();
    expect(notifier.notify).not.toHaveBeenCalled();
  });
});
