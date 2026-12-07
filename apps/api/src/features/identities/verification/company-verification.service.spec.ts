import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { CompanyVerificationService } from './company-verification.service';
import {
  createdData,
  file,
  makeServices,
  request,
  updatedData,
} from './verification.test-utils';

describe('CompanyVerificationService («طلب التوثيق»)', () => {
  let prisma: ReturnType<typeof makeServices>['prisma'];
  let storage: ReturnType<typeof makeServices>['storage'];
  let service: CompanyVerificationService;
  let flags: ReturnType<typeof makeServices>['flags'];
  // What the first update wrote
  const updated = () => updatedData(prisma);

  beforeEach(() => {
    ({ prisma, storage, flags, owner: service } = makeServices());
  });

  describe('submit', () => {
    it('stores the licence with the file details, normalised', async () => {
      const view = await service.submit(
        'user-1',
        'company-1',
        { licenseNumber: ' ٦٧٤٣ 963845', licenseActivity: 'مقاول عام' },
        file,
      );

      expect(storage.uploadFile).toHaveBeenCalledWith(file, 'company-licenses');
      const created = (
        prisma.companyVerificationRequest.create.mock.calls[0] as [
          { data: Record<string, unknown> },
        ]
      )[0].data;
      expect(created).toMatchObject({
        identityId: 'company-1',
        licenseNumber: '6743963845',
        licenseActivity: 'مقاول عام',
        licenseFileUrl: 'https://cdn/new.jpg',
        licenseFileName: 'license.jpg',
        licenseFileSize: 204800,
        licenseFileType: 'image/jpeg',
      });
      expect(view.status).toBe('PENDING');
    });

    it('needs the licence number and image', async () => {
      await expect(
        service.submit('user-1', 'company-1', {}, file),
      ).rejects.toThrow('رقم الرخصة مطلوب');
      await expect(
        service.submit('user-1', 'company-1', { licenseNumber: '1' }),
      ).rejects.toThrow('صورة الرخصة مطلوبة');
    });

    it('refuses a second request while one is open', async () => {
      prisma.companyVerificationRequest.findFirst.mockResolvedValue(request());
      await expect(
        service.submit('user-1', 'company-1', { licenseNumber: '1' }, file),
      ).rejects.toThrow(ConflictException);
    });

    it('refuses a licence another company or office holds', async () => {
      prisma.officeIdentityData.findFirst.mockResolvedValue({ id: 'o-1' });
      await expect(
        service.submit('user-1', 'company-1', { licenseNumber: '1' }, file),
      ).rejects.toThrow('رقم الترخيص مسجل مسبقاً');
      expect(storage.uploadFile).not.toHaveBeenCalled();
    });

    it('is for an own company or office only', async () => {
      prisma.identity.findFirst.mockResolvedValueOnce(null);
      await expect(service.getMine('user-2', 'company-1')).rejects.toThrow(
        NotFoundException,
      );
      prisma.identity.findFirst.mockResolvedValueOnce({
        id: 'person-1',
        type: 'INDIVIDUAL',
        companyData: null,
        officeData: null,
      });
      await expect(service.getMine('user-1', 'person-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    // Owner: an office is verified like a company; it names النشاط (no
    // registered specialty)
    it('an office sends its request, with the activity it names', async () => {
      prisma.identity.findFirst.mockResolvedValue({
        id: 'office-1',
        type: 'OFFICE',
        companyData: null,
        officeData: { isVerified: false },
      });
      expect(await service.getMine('user-1', 'office-1')).toMatchObject({
        isVerified: false,
        request: null,
      });

      await service.submit(
        'user-1',
        'office-1',
        { licenseNumber: '5648/2025', licenseActivity: 'وساطة عقارية' },
        file,
      );
      expect(prisma.companyVerificationRequest.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          identityId: 'office-1',
          licenseActivity: 'وساطة عقارية',
        }),
      });
    });

    it('refuses an already verified company', async () => {
      prisma.identity.findFirst.mockResolvedValue({
        id: 'company-1',
        type: 'COMPANY',
        companyData: { isVerified: true },
      });
      await expect(
        service.submit('user-1', 'company-1', { licenseNumber: '1' }, file),
      ).rejects.toThrow('حسابك موثق بالفعل');
    });
  });

  // QA: a company registered for one specialty was verified under another
  describe('النشاط is the registered specialty', () => {
    const created = () =>
      (
        prisma.companyVerificationRequest.create.mock.calls[0] as [
          { data: Record<string, unknown> },
        ]
      )[0].data;

    it('takes the specialty, whatever the app sends', async () => {
      prisma.identity.findFirst.mockResolvedValue({
        id: 'company-1',
        type: 'COMPANY',
        companyData: { isVerified: false, specialty: 'مقاولات' },
      });
      await service.submit(
        'user-1',
        'company-1',
        { licenseNumber: '1', licenseActivity: 'وساطة عقارية' },
        file,
      );
      expect(created().licenseActivity).toBe('مقاولات');
    });

    it('a company without a specialty (older accounts) names it', async () => {
      prisma.identity.findFirst.mockResolvedValue({
        id: 'company-1',
        type: 'COMPANY',
        companyData: { isVerified: false, specialty: null },
      });
      await service.submit(
        'user-1',
        'company-1',
        { licenseNumber: '1', licenseActivity: 'مقاول عام' },
        file,
      );
      expect(created().licenseActivity).toBe('مقاول عام');
    });

    it('sent back for النشاط, the resubmit takes the specialty too', async () => {
      prisma.identity.findFirst.mockResolvedValue({
        id: 'company-1',
        type: 'COMPANY',
        companyData: { isVerified: false, specialty: 'مقاولات' },
      });
      prisma.companyVerificationRequest.findFirst.mockResolvedValue(
        request({
          status: 'CHANGES_REQUESTED',
          issues: { licenseActivity: 'غير مطابق' },
        }),
      );
      await service.resubmit('user-1', 'company-1', {
        licenseActivity: 'وساطة عقارية',
      });
      expect(updated().licenseActivity).toBe('مقاولات');
    });
  });

  describe('resubmit («اعادة ارسال الطلب»)', () => {
    it('changes only the fields sent back, then waits for review again', async () => {
      prisma.companyVerificationRequest.findFirst.mockResolvedValue(
        request({
          status: 'CHANGES_REQUESTED',
          issues: { licenseFile: 'غير واضحة', licenseNumber: 'غير مطابق' },
        }),
      );

      await service.resubmit(
        'user-1',
        'company-1',
        { licenseNumber: '98576389', licenseActivity: 'تجاهل' },
        file,
      );

      const data = updated();
      expect(data).toMatchObject({
        licenseNumber: '98576389',
        licenseFileUrl: 'https://cdn/new.jpg',
        status: 'PENDING',
      });
      // النشاط was accepted: left as it was
      expect(data.licenseActivity).toBeUndefined();
      // The replaced image is removed
      expect(storage.deleteFile).toHaveBeenCalledWith('https://cdn/old.jpg');
    });

    it('needs the new image when the image was sent back', async () => {
      prisma.companyVerificationRequest.findFirst.mockResolvedValue(
        request({ status: 'CHANGES_REQUESTED', issues: { licenseFile: 'x' } }),
      );
      await expect(service.resubmit('user-1', 'company-1', {})).rejects.toThrow(
        'صورة الرخصة مطلوبة',
      );
    });

    it('has nothing to resubmit without a request sent back', async () => {
      await expect(
        service.resubmit('user-1', 'company-1', {}, file),
      ).rejects.toThrow('لا يوجد طلب بحاجة إلى استكمال');
    });
  });

  // «تحديث البيانات»: a verified account renews its licence before expiry
  describe('renewal', () => {
    const DAY = 24 * 60 * 60 * 1000;
    const verified = (expiresInDays: number | null) => ({
      id: 'company-1',
      type: 'COMPANY',
      companyData: {
        isVerified: true,
        specialty: 'مقاولات',
        licenseNumber: '6743963845',
        licenseActivity: 'مقاولات',
        licenseExpiry: '15 ابريل 2027',
        licenseExpiresAt:
          expiresInDays === null
            ? null
            : new Date(Date.now() + expiresInDays * DAY),
        licenseFileUrl: 'https://cdn/verified.jpg',
      },
    });
    const renew = (dto: Record<string, string> = {}, f?: Express.Multer.File) =>
      service.submit(
        'user-1',
        'company-1',
        { kind: 'RENEWAL', licenseExpiry: '20 مايو 2028', ...dto },
        f,
      );

    it('is due within 30 days of expiry, with nothing open', async () => {
      prisma.identity.findFirst.mockResolvedValue(verified(10));
      expect(await service.getMine('user-1', 'company-1')).toMatchObject({
        isVerified: true,
        renewalDue: true,
        license: { licenseNumber: '6743963845', licenseActivity: 'مقاولات' },
      });

      prisma.identity.findFirst.mockResolvedValue(verified(60));
      expect((await service.getMine('user-1', 'company-1')).renewalDue).toBe(
        false,
      );

      // An expiry that couldn't be read: never due
      prisma.identity.findFirst.mockResolvedValue(verified(null));
      expect((await service.getMine('user-1', 'company-1')).renewalDue).toBe(
        false,
      );
    });

    it('is not due while a renewal is under review', async () => {
      prisma.identity.findFirst.mockResolvedValue(verified(10));
      prisma.companyVerificationRequest.findFirst.mockResolvedValue(
        request({ kind: 'RENEWAL', status: 'PENDING' }),
      );
      expect((await service.getMine('user-1', 'company-1')).renewalDue).toBe(
        false,
      );
    });

    it('keeps the number and النشاط, takes the new expiry, reuses the image', async () => {
      prisma.identity.findFirst.mockResolvedValue(verified(10));
      await renew({
        licenseNumber: '11111',
        licenseActivity: 'وساطة',
        licenseExpiryDate: '2028-05-20',
      });

      expect(storage.uploadFile).not.toHaveBeenCalled();
      expect(createdData(prisma)).toMatchObject({
        kind: 'RENEWAL',
        licenseNumber: '6743963845',
        licenseActivity: 'مقاولات',
        licenseExpiry: '20 مايو 2028',
        licenseExpiresAt: new Date('2028-05-20'),
        licenseFileUrl: 'https://cdn/verified.jpg',
      });
    });

    it('stores a new image when one is sent', async () => {
      prisma.identity.findFirst.mockResolvedValue(verified(10));
      await renew({}, file);
      expect(createdData(prisma)).toMatchObject({
        licenseFileUrl: 'https://cdn/new.jpg',
        licenseFileName: 'license.jpg',
      });
    });

    // OFF until an admin turns it on (production has real accounts)
    it('is neither due nor accepted while the license-renewal flag is off', async () => {
      flags.isEnabled.mockResolvedValue(false);
      prisma.identity.findFirst.mockResolvedValue(verified(10));
      expect((await service.getMine('user-1', 'company-1')).renewalDue).toBe(
        false,
      );
      await expect(renew()).rejects.toThrow('تجديد الرخصة غير متاح حالياً');
      expect(prisma.companyVerificationRequest.create).not.toHaveBeenCalled();
    });

    it('needs the new expiry', async () => {
      prisma.identity.findFirst.mockResolvedValue(verified(10));
      await expect(renew({ licenseExpiry: '' })).rejects.toThrow(
        'تاريخ الانتهاء مطلوب',
      );
    });

    it('is refused before the 30 days and for an unverified account', async () => {
      prisma.identity.findFirst.mockResolvedValue(verified(60));
      await expect(renew()).rejects.toThrow(BadRequestException);

      prisma.identity.findFirst.mockResolvedValue({
        id: 'company-1',
        type: 'COMPANY',
        companyData: { isVerified: false },
      });
      await expect(renew()).rejects.toThrow(
        'تجديد الرخصة متاح للحسابات الموثقة فقط',
      );
      expect(prisma.companyVerificationRequest.create).not.toHaveBeenCalled();
    });

    it("a renewal sent back for its image keeps the verified licence's file", async () => {
      prisma.identity.findFirst.mockResolvedValue(verified(10));
      prisma.companyVerificationRequest.findFirst.mockResolvedValue(
        request({
          kind: 'RENEWAL',
          status: 'CHANGES_REQUESTED',
          licenseFileUrl: 'https://cdn/verified.jpg',
          issues: { licenseFile: 'غير واضحة' },
        }),
      );
      await service.resubmit('user-1', 'company-1', {}, file);
      expect(updated().licenseFileUrl).toBe('https://cdn/new.jpg');
      expect(storage.deleteFile).not.toHaveBeenCalled();
    });
  });
});
