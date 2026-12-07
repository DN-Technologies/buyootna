import { makeServices, request, updatedData } from './verification.test-utils';
import { VerificationReviewService } from './verification-review.service';

describe('VerificationReviewService (the admin on «طلب التوثيق»)', () => {
  let prisma: ReturnType<typeof makeServices>['prisma'];
  let service: VerificationReviewService;
  const updated = () => updatedData(prisma);

  beforeEach(() => {
    ({ prisma, review: service } = makeServices());
  });

  it('approving copies the licence onto the company and verifies it', async () => {
    prisma.companyVerificationRequest.findFirst.mockResolvedValue(request());

    await service.approve('company-1', 'admin-1');

    expect(prisma.companyIdentityData.update).toHaveBeenCalledWith({
      where: { identityId: 'company-1' },
      data: {
        licenseNumber: '6743963845',
        licenseActivity: 'مقاول عام',
        licenseExpiry: '15 ابريل 2027',
        licenseExpiresAt: null,
        licenseRenewalNotifiedAt: null,
        licenseFileUrl: 'https://cdn/old.jpg',
        isVerified: true,
      },
    });
    expect(updated()).toMatchObject({
      status: 'APPROVED',
      reviewedById: 'admin-1',
    });
  });

  // Owner: an office is verified like a company
  it("approving an office's request copies the licence onto the office", async () => {
    prisma.identity.findUnique.mockResolvedValue({ type: 'OFFICE' });
    prisma.companyVerificationRequest.findFirst.mockResolvedValue(request());

    await service.approve('office-1', 'admin-1');

    expect(prisma.officeIdentityData.update).toHaveBeenCalledWith({
      where: { identityId: 'office-1' },
      data: expect.objectContaining({
        licenseNumber: '6743963845',
        isVerified: true,
      }),
    });
    expect(prisma.companyIdentityData.update).not.toHaveBeenCalled();
  });

  it('approving without a pending request does nothing', async () => {
    expect(await service.approve('company-1')).toBeNull();
    expect(prisma.companyIdentityData.update).not.toHaveBeenCalled();
  });

  it('sends chosen fields back with their reasons', async () => {
    prisma.companyVerificationRequest.findFirst.mockResolvedValue(request());

    await service.requestChanges('company-1', {
      licenseNumber: ' غير مطابق ',
      licenseExpiry: '',
    });

    expect(updated()).toMatchObject({
      status: 'CHANGES_REQUESTED',
      issues: { licenseNumber: 'غير مطابق' },
    });
  });

  it('a general note alone asks for the whole licence again', async () => {
    prisma.companyVerificationRequest.findFirst.mockResolvedValue(request());

    await service.requestChanges('company-1', { note: 'الرخصة منتهية' });

    expect(updated().issues).toEqual({
      note: 'الرخصة منتهية',
      licenseFile: 'الرخصة منتهية',
      licenseNumber: 'الرخصة منتهية',
      licenseActivity: 'الرخصة منتهية',
      licenseExpiry: 'الرخصة منتهية',
    });
  });

  // It always wrote to the company's table: P2025 for an office
  it("sending an office's request back drops the office's badge", async () => {
    prisma.identity.findUnique.mockResolvedValue({ type: 'OFFICE' });
    prisma.companyVerificationRequest.findFirst.mockResolvedValue(request());

    await service.requestChanges('office-1', { licenseFile: 'غير واضحة' });

    expect(prisma.officeIdentityData.update).toHaveBeenCalledWith({
      where: { identityId: 'office-1' },
      data: { isVerified: false },
    });
    expect(prisma.companyIdentityData.update).not.toHaveBeenCalled();
  });

  // Owner: the badge stays during renewal
  it('sending a renewal back keeps the badge', async () => {
    prisma.companyVerificationRequest.findFirst.mockResolvedValue(
      request({ kind: 'RENEWAL' }),
    );

    await service.requestChanges('company-1', { licenseExpiry: 'غير مطابق' });

    expect(prisma.companyIdentityData.update).not.toHaveBeenCalled();
    expect(updated()).toMatchObject({ status: 'CHANGES_REQUESTED' });
  });

  it('approving a renewal sets the new expiry and restarts the reminder', async () => {
    const expiresAt = new Date('2028-05-20');
    prisma.companyVerificationRequest.findFirst.mockResolvedValue(
      request({
        kind: 'RENEWAL',
        licenseExpiry: '20 مايو 2028',
        licenseExpiresAt: expiresAt,
      }),
    );

    await service.approve('company-1', 'admin-1');

    expect(prisma.companyIdentityData.update.mock.calls[0]).toMatchObject([
      {
        where: { identityId: 'company-1' },
        data: {
          licenseExpiry: '20 مايو 2028',
          licenseExpiresAt: expiresAt,
          licenseRenewalNotifiedAt: null,
          isVerified: true,
        },
      },
    ]);
  });
});
