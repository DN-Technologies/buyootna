import { Test, TestingModule } from '@nestjs/testing';
import { IdentitiesService } from './identities.service';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { StorageService } from 'src/core/storage/storage.service';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { IdentityType, Prisma } from '@prisma/client';
import { TERMS_VERSION } from '../auth/dto/terms-acceptance.dto';

interface IdentityCreateArgs {
  data: {
    userId: string;
    type: IdentityType;
    isActive: boolean;
    termsAcceptedAt?: Date;
    termsVersion?: string;
    individualData?: {
      create: { name?: string; whatsapp?: string; avatarUrl?: string };
    };
    companyData?: {
      create: {
        licenseNumber: string | null;
        logoUrl: string | null;
        status?: string;
        specialty?: string;
      };
    };
    officeData?: { create: { licenseNumber: string; status?: string } };
  };
}

const file = { originalname: 'x.png' } as Express.Multer.File;

describe('IdentitiesService', () => {
  let service: IdentitiesService;

  const mockPrismaService = {
    identity: {
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
    },
    companyIdentityData: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    companyService: { count: jest.fn() },
    officeIdentityData: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    individualIdentityData: { update: jest.fn() },
    reviewRequest: { create: jest.fn() },
    companyVerificationRequest: { create: jest.fn() },
    companySubscription: { findFirst: jest.fn(), create: jest.fn() },
    $executeRaw: jest.fn(),
    $transaction: jest.fn(),
  };
  const mockStorage = {
    uploadFile: jest.fn(),
    deleteFile: jest.fn(),
  };

  const createCalls = () =>
    mockPrismaService.identity.create.mock.calls as IdentityCreateArgs[][];

  const reviewRequestData = () =>
    (
      mockPrismaService.reviewRequest.create.mock.calls as [
        { data: Record<string, unknown> },
      ][]
    )[0][0].data;

  beforeEach(async () => {
    jest.clearAllMocks();
    // The transaction client is the same mock, so checks inside it are visible
    mockPrismaService.$transaction.mockImplementation(
      (cb: (tx: typeof mockPrismaService) => unknown) => cb(mockPrismaService),
    );
    mockPrismaService.identity.findFirst.mockResolvedValue(null);
    mockPrismaService.identity.count.mockResolvedValue(0);
    mockPrismaService.companyIdentityData.findFirst.mockResolvedValue(null);
    mockPrismaService.officeIdentityData.findFirst.mockResolvedValue(null);
    mockStorage.uploadFile.mockImplementation(
      (_f: unknown, folder: string) => `https://bucket/${folder}/f.png`,
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IdentitiesService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: StorageService, useValue: mockStorage },
      ],
    }).compile();

    service = module.get<IdentitiesService>(IdentitiesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createIndividual', () => {
    it('throws 409 when the user already has an INDIVIDUAL identity', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue({
        id: 'identity-existing',
      });

      await expect(service.createIndividual('user-1', {})).rejects.toThrow(
        ConflictException,
      );

      expect(mockPrismaService.identity.findFirst).toHaveBeenCalledWith({
        where: { userId: 'user-1', type: IdentityType.INDIVIDUAL },
        select: { id: true },
      });
      expect(mockPrismaService.identity.create).not.toHaveBeenCalled();
    });

    it('creates the identity with isActive:true when this is the very first identity for the user', async () => {
      mockPrismaService.identity.create.mockResolvedValue({ id: 'identity-1' });

      await service.createIndividual('user-1', { name: 'Ali' });

      const createArgs = createCalls()[0][0];
      expect(createArgs.data.userId).toBe('user-1');
      expect(createArgs.data.type).toBe(IdentityType.INDIVIDUAL);
      expect(createArgs.data.isActive).toBe(true);
    });

    it('creates the identity with isActive:false when the user already has other identities', async () => {
      mockPrismaService.identity.count.mockResolvedValue(1);
      mockPrismaService.identity.create.mockResolvedValue({ id: 'identity-2' });

      await service.createIndividual('user-1', {});

      expect(createCalls()[0][0].data.isActive).toBe(false);
    });

    it('passes dto.name/whatsapp/avatarUrl through to individualData.create', async () => {
      mockPrismaService.identity.create.mockResolvedValue({ id: 'identity-1' });

      await service.createIndividual('user-1', {
        name: 'Ali',
        whatsapp: '+96555123456',
        avatarUrl: 'https://example.com/avatar.png',
      });

      expect(createCalls()[0][0].data.individualData?.create).toEqual({
        name: 'Ali',
        whatsapp: '+96555123456',
        avatarUrl: 'https://example.com/avatar.png',
      });
    });
  });

  describe('createCompany / createOffice', () => {
    const companyDto = {
      acceptTerms: true,
      name: 'شركة',
      licenseNumber: ' ١٢٣ ٤٥ ',
      specialty: 'مكتب هندسي',
    };

    beforeEach(() => {
      mockPrismaService.identity.create.mockImplementation(
        (args: IdentityCreateArgs) =>
          Promise.resolve({
            id: 'identity-c',
            companyData: args.data.companyData ? { id: 'cd-1' } : null,
            officeData: args.data.officeData ? { id: 'od-1' } : null,
          }),
      );
    });

    it('stores the normalised licence and approves the company at once, on its trial', async () => {
      await service.createCompany('user-1', companyDto, file);

      const data = createCalls()[0][0].data;
      expect(data.type).toBe(IdentityType.COMPANY);
      expect(data.companyData?.create.licenseNumber).toBe('12345');
      expect(data.companyData?.create.logoUrl).toBe(
        'https://bucket/company-logos/f.png',
      );
      // No admin wait: listed straight away, with no approval request
      expect(data.companyData?.create.status).toBe('APPROVED');
      expect(mockPrismaService.reviewRequest.create).not.toHaveBeenCalled();
      expect(
        mockPrismaService.companySubscription.create.mock.calls,
      ).toMatchObject([
        [{ data: { identityId: 'identity-c', kind: 'TRIAL' } }],
      ]);
      // Locked on both the persona slot and the licence
      expect(mockPrismaService.$executeRaw).toHaveBeenCalledTimes(2);
      expect(data.companyData?.create.specialty).toBe('مكتب هندسي');
    });

    // The licence comes with «طلب التوثيق»; sign-up asks «التخصص»
    it('creates a company without a licence, with its specialty', async () => {
      await service.createCompany('user-1', {
        acceptTerms: true,
        name: 'شركة',
        specialty: 'مكتب هندسي',
      });

      const data = createCalls()[0][0].data;
      expect(data.companyData?.create.licenseNumber).toBeNull();
      expect(data.companyData?.create.specialty).toBe('مكتب هندسي');
      expect(data.companyData?.create.status).toBe('APPROVED');
      // Only the persona slot is locked: there's no licence to hold
      expect(mockPrismaService.$executeRaw).toHaveBeenCalledTimes(1);
    });

    // QA: «إضافة حساب» › شركة created the profile with the terms unticked
    it('records the terms agreed to on the new company and office', async () => {
      await service.createCompany('user-1', companyDto);
      await service.createOffice('user-1', companyDto);

      for (const [args] of createCalls()) {
        expect(args.data.termsAcceptedAt).toBeInstanceOf(Date);
        expect(args.data.termsVersion).toBe(TERMS_VERSION);
      }
    });

    it("takes an older app build's النشاط as the specialty", async () => {
      await service.createCompany('user-1', {
        acceptTerms: true,
        name: 'شركة',
        licenseActivity: 'مقاولات عامة',
      });
      expect(createCalls()[0][0].data.companyData?.create.specialty).toBe(
        'مقاولات عامة',
      );
    });

    it('refuses a company with no specialty', async () => {
      await expect(
        service.createCompany('user-1', { acceptTerms: true, name: 'شركة' }),
      ).rejects.toThrow('التخصص مطلوب');
      expect(mockPrismaService.identity.create).not.toHaveBeenCalled();
    });

    // Owner: an office is verified like a company: it signs up without a
    // licence and is live at once
    it('an office signs up without a licence, live and unverified', async () => {
      await service.createOffice('user-1', { name: 'مكتب' } as never);
      const office = createCalls()[0][0].data.officeData?.create;
      expect(office).toMatchObject({ status: 'APPROVED', licenseNumber: null });
      expect(office).not.toHaveProperty('isVerified');
      expect(mockPrismaService.reviewRequest.create).not.toHaveBeenCalled();
      expect(
        mockPrismaService.companyVerificationRequest.create,
      ).not.toHaveBeenCalled();
    });

    it('refuses a second company with 409 and uploads nothing', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue({ id: 'c-old' });

      await expect(
        service.createCompany('user-1', companyDto, file, file),
      ).rejects.toThrow('لديك حساب شركة بالفعل');
      expect(mockStorage.uploadFile).not.toHaveBeenCalled();
      expect(mockPrismaService.identity.create).not.toHaveBeenCalled();
    });

    it('refuses a licence already used by an office with 409 and uploads nothing', async () => {
      mockPrismaService.officeIdentityData.findFirst.mockResolvedValue({
        id: 'od-other',
      });

      await expect(
        service.createCompany('user-1', companyDto, file),
      ).rejects.toThrow('رقم الترخيص مسجل مسبقاً');
      expect(
        mockPrismaService.companyIdentityData.findFirst,
      ).toHaveBeenCalledWith({
        where: { licenseNumber: '12345' },
        select: { id: true },
      });
      expect(mockStorage.uploadFile).not.toHaveBeenCalled();
    });

    it('deletes the uploaded files and returns 409 when a concurrent create wins the licence', async () => {
      mockPrismaService.identity.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('dup', {
          code: 'P2002',
          clientVersion: 'x',
          meta: { target: ['licenseNumber'] },
        }),
      );

      await expect(
        service.createOffice('user-1', companyDto, file, file),
      ).rejects.toThrow('رقم الترخيص مسجل مسبقاً');
      expect(mockStorage.deleteFile).toHaveBeenCalledWith(
        'https://bucket/office-logos/f.png',
      );
      expect(mockStorage.deleteFile).toHaveBeenCalledWith(
        'https://bucket/office-licenses/f.png',
      );
    });

    it("an older app's licence at sign-up becomes the office's «طلب التوثيق»", async () => {
      await service.createOffice('user-1', companyDto, undefined, file);

      expect(createCalls()[0][0].data.officeData?.create.status).toBe(
        'APPROVED',
      );
      expect(
        mockPrismaService.companyVerificationRequest.create,
      ).toHaveBeenCalledWith({
        data: expect.objectContaining({
          identityId: 'identity-c',
          licenseNumber: '12345',
          licenseFileUrl: expect.any(String),
        }),
      });
      // No admin approval request, and no company trial
      expect(mockPrismaService.reviewRequest.create).not.toHaveBeenCalled();
      expect(
        mockPrismaService.companySubscription.create,
      ).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const companyIdentity = {
      id: 'identity-c',
      userId: 'user-1',
      type: IdentityType.COMPANY,
      companyData: { id: 'cd-1', licenseNumber: '12345' },
    };
    const officeIdentity = {
      id: 'identity-o',
      userId: 'user-1',
      type: IdentityType.OFFICE,
      officeData: { id: 'od-1', licenseNumber: '12345' },
    };

    // An office's licence changes only through «طلب التوثيق», as a company's
    it("uploads an office's logo but ignores its licence file and fields", async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue(officeIdentity);
      mockPrismaService.officeIdentityData.update.mockResolvedValue({});

      await service.update(
        'user-1',
        'identity-o',
        { about: 'نبذة', licenseNumber: '999', licenseExpiry: '2030' },
        file,
        file,
      );

      expect(mockStorage.uploadFile).toHaveBeenCalledTimes(1);
      expect(mockStorage.uploadFile).toHaveBeenCalledWith(file, 'office-logos');
      const { data } = (
        mockPrismaService.officeIdentityData.update.mock.calls[0] as [
          { data: Record<string, unknown> },
        ]
      )[0];
      expect(data).toMatchObject({ about: 'نبذة' });
      for (const key of [
        'licenseNumber',
        'licenseExpiry',
        'licenseActivity',
        'licenseFileUrl',
      ]) {
        expect(data).not.toHaveProperty(key);
      }
    });

    // «طلب التوثيق»: a company's licence is reviewed before the badge, so
    // edit profile (including older app builds) can't change it
    it("uploads a company's logo but ignores its licence file and fields", async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue(companyIdentity);
      mockPrismaService.companyIdentityData.update.mockResolvedValue({});

      await service.update(
        'user-1',
        'identity-c',
        { about: 'نبذة', licenseNumber: '999', licenseExpiry: '2030' },
        file,
        file,
      );

      expect(mockStorage.uploadFile).toHaveBeenCalledTimes(1);
      expect(mockStorage.uploadFile).toHaveBeenCalledWith(
        file,
        'company-logos',
      );
      const { data } = (
        mockPrismaService.companyIdentityData.update.mock.calls[0] as [
          { data: Record<string, unknown> },
        ]
      )[0];
      expect(data).toMatchObject({
        about: 'نبذة',
        logoUrl: 'https://bucket/company-logos/f.png',
      });
      for (const key of [
        'licenseNumber',
        'licenseExpiry',
        'licenseActivity',
        'licenseFileUrl',
      ]) {
        expect(data).not.toHaveProperty(key);
      }
      expect(mockStorage.deleteFile).not.toHaveBeenCalled();
    });

    // Owner: a cover image instead of the navy band («صورة الغلاف»)
    describe('cover', () => {
      const cover = {
        originalname: 'c.jpg',
        mimetype: 'image/jpeg',
        size: 200_000,
      } as Express.Multer.File;
      const OLD = 'https://bucket/company-covers/old.jpg';
      const companyData = () =>
        (
          mockPrismaService.companyIdentityData.update.mock.calls[0] as [
            { data: Record<string, unknown> },
          ]
        )[0].data;

      beforeEach(() => {
        mockPrismaService.identity.findFirst.mockResolvedValue(companyIdentity);
        mockPrismaService.companyIdentityData.update.mockResolvedValue({});
        mockPrismaService.companyIdentityData.findUnique.mockResolvedValue({
          coverUrl: OLD,
          specialty: null,
          name: 'شركة',
          isVerified: false,
        });
      });

      it('uploads a new cover to its folder, saves it and deletes the old one', async () => {
        await service.update(
          'user-1',
          'identity-c',
          {},
          undefined,
          undefined,
          cover,
        );
        expect(mockStorage.uploadFile).toHaveBeenCalledWith(
          cover,
          'company-covers',
        );
        expect(companyData().coverUrl).toBe(
          'https://bucket/company-covers/f.png',
        );
        expect(mockStorage.deleteFile).toHaveBeenCalledWith(OLD);
      });

      it('«إزالة الغلاف» clears it and deletes the file', async () => {
        await service.update('user-1', 'identity-c', {
          removeCover: 'true',
        });
        expect(mockStorage.uploadFile).not.toHaveBeenCalled();
        expect(companyData().coverUrl).toBeNull();
        expect(mockStorage.deleteFile).toHaveBeenCalledWith(OLD);
      });

      it('an edit without a cover leaves it alone', async () => {
        await service.update('user-1', 'identity-c', { about: 'نبذة' });
        expect(companyData().coverUrl).toBeUndefined();
        expect(mockStorage.deleteFile).not.toHaveBeenCalled();
      });

      it('refuses a non-image or a file over 5 MB before uploading', async () => {
        await expect(
          service.update('user-1', 'identity-c', {}, undefined, undefined, {
            ...cover,
            mimetype: 'application/pdf',
          }),
        ).rejects.toThrow(BadRequestException);
        await expect(
          service.update('user-1', 'identity-c', {}, undefined, undefined, {
            ...cover,
            size: 6 * 1024 * 1024,
          }),
        ).rejects.toThrow(BadRequestException);
        expect(mockStorage.uploadFile).not.toHaveBeenCalled();
      });

      it('a failed save removes the new cover and keeps the old one', async () => {
        mockPrismaService.companyIdentityData.update.mockRejectedValueOnce(
          new Error('db'),
        );
        await expect(
          service.update(
            'user-1',
            'identity-c',
            {},
            undefined,
            undefined,
            cover,
          ),
        ).rejects.toThrow('db');
        expect(mockStorage.deleteFile).toHaveBeenCalledWith(
          'https://bucket/company-covers/f.png',
        );
        expect(mockStorage.deleteFile).not.toHaveBeenCalledWith(OLD);
      });

      it("an office's cover goes to its own folder", async () => {
        mockPrismaService.identity.findFirst.mockResolvedValue(officeIdentity);
        mockPrismaService.officeIdentityData.findUnique.mockResolvedValue({
          coverUrl: null,
        });
        mockPrismaService.officeIdentityData.update.mockResolvedValue({});
        await service.update(
          'user-1',
          'identity-o',
          {},
          undefined,
          undefined,
          cover,
        );
        expect(mockStorage.uploadFile).toHaveBeenCalledWith(
          cover,
          'office-covers',
        );
        expect(mockStorage.deleteFile).not.toHaveBeenCalled();
      });
    });

    // Owner: a verified company keeps its name and «التخصص»
    describe('a verified company', () => {
      beforeEach(() => {
        mockPrismaService.identity.findFirst.mockResolvedValue(companyIdentity);
        mockPrismaService.companyIdentityData.findUnique.mockResolvedValue({
          name: 'البنيان',
          specialty: 'التشطيب',
          isVerified: true,
        });
        mockPrismaService.companyIdentityData.update.mockResolvedValue({});
        mockPrismaService.companyService.count.mockResolvedValue(0);
      });

      it.each([
        ['name', { name: 'اسم آخر' }],
        ['specialty', { specialty: 'التنظيف' }],
      ])("can't change its %s", async (_, dto) => {
        await expect(
          service.update('user-1', 'identity-c', dto as never),
        ).rejects.toMatchObject({
          response: expect.objectContaining({ code: 'VERIFIED_FIELDS_LOCKED' }),
        });
        expect(
          mockPrismaService.companyIdentityData.update,
        ).not.toHaveBeenCalled();
      });

      it('saves the rest, with the same or empty name and specialty', async () => {
        await service.update('user-1', 'identity-c', {
          name: 'البنيان',
          specialty: '',
          about: 'نبذة',
        });
        expect(mockPrismaService.companyIdentityData.update).toHaveBeenCalled();
      });

      it('an unverified company can still change them', async () => {
        mockPrismaService.companyIdentityData.findUnique.mockResolvedValue({
          name: 'البنيان',
          specialty: 'التشطيب',
          isVerified: false,
        });
        await service.update('user-1', 'identity-c', {
          name: 'اسم آخر',
          specialty: 'التنظيف',
        });
        expect(mockPrismaService.companyIdentityData.update).toHaveBeenCalled();
      });
    });

    it('deletes the uploaded files when the update write fails', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue(companyIdentity);
      mockPrismaService.companyIdentityData.update.mockRejectedValue(
        new Error('db down'),
      );

      await expect(
        service.update('user-1', 'identity-c', {}, file, file),
      ).rejects.toThrow('db down');

      expect(mockStorage.deleteFile).toHaveBeenCalledWith(
        'https://bucket/company-logos/f.png',
      );
    });

    it('refuses a bio over 300 characters, before uploading or writing', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue(companyIdentity);

      await expect(
        service.update(
          'user-1',
          'identity-c',
          { about: 'ا'.repeat(301) },
          file,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockStorage.uploadFile).not.toHaveBeenCalled();
      expect(
        mockPrismaService.companyIdentityData.update,
      ).not.toHaveBeenCalled();
    });

    it('saves مواعيد العمل sent as JSON text in a multipart body', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue(companyIdentity);
      mockPrismaService.companyIdentityData.update.mockResolvedValue({});
      const week = [
        { day: 0, open: true, ranges: [{ from: '09:00', to: '17:00' }] },
      ];

      await service.update('user-1', 'identity-c', {
        workingHours: JSON.stringify(week),
      });

      expect(mockPrismaService.companyIdentityData.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ workingHours: week }) as unknown,
        }),
      );
    });

    it('leaves مواعيد العمل alone when they are not sent', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue(companyIdentity);
      mockPrismaService.companyIdentityData.update.mockResolvedValue({});

      await service.update('user-1', 'identity-c', { about: 'نبذة' });

      const { data } = (
        mockPrismaService.companyIdentityData.update.mock.calls as {
          data: { workingHours?: unknown };
        }[][]
      )[0][0];
      expect(data.workingHours).toBeUndefined();
    });

    it('saves the HQ map point sent as multipart text as numbers', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue(companyIdentity);
      mockPrismaService.companyIdentityData.update.mockResolvedValue({});

      await service.update('user-1', 'identity-c', {
        hqLocation: 'حولي - السالمية',
        latitude: '29.3376' as unknown as number,
        longitude: '48.0759' as unknown as number,
      });

      const { data } = (
        mockPrismaService.companyIdentityData.update.mock.calls as {
          data: { latitude?: unknown; longitude?: unknown };
        }[][]
      )[0][0];
      expect(data.latitude).toBe(29.3376);
      expect(data.longitude).toBe(48.0759);
    });

    it('updates from a plain JSON body without touching storage', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue(companyIdentity);
      mockPrismaService.companyIdentityData.update.mockResolvedValue({});

      await service.update('user-1', 'identity-c', { about: 'نبذة' });

      expect(mockStorage.uploadFile).not.toHaveBeenCalled();
      expect(mockPrismaService.companyIdentityData.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ about: 'نبذة' }),
        }),
      );
    });

    it('ignores files for an INDIVIDUAL identity update', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue({
        id: 'identity-i',
        userId: 'user-1',
        type: IdentityType.INDIVIDUAL,
        individualData: { id: 'id-1' },
      });
      mockPrismaService.individualIdentityData.update.mockResolvedValue({});

      await service.update('user-1', 'identity-i', { name: 'علي' }, file, file);

      expect(mockStorage.uploadFile).not.toHaveBeenCalled();
      expect(
        mockPrismaService.individualIdentityData.update,
      ).toHaveBeenCalledWith(
        expect.objectContaining({ data: { name: 'علي' } }),
      );
    });
  });

  // «رسائل بيوتنا الرسمية»: no profile may pose as Buyootna
  describe('reserved names', () => {
    const reserved = {
      response: expect.objectContaining({ code: 'RESERVED_NAME' }) as unknown,
    };

    it('refuses «بيوتنا» as a new individual profile', async () => {
      await expect(
        service.createIndividual('user-1', { name: 'بيـوتنا' }),
      ).rejects.toMatchObject(reserved);
      expect(mockPrismaService.identity.create).not.toHaveBeenCalled();
    });

    it('refuses a company or an office named «دعم بيوتنا» before any upload', async () => {
      await expect(
        service.createCompany(
          'user-1',
          { acceptTerms: true, name: 'دعم بيوتنا', specialty: 'x' },
          file,
        ),
      ).rejects.toMatchObject(reserved);
      await expect(
        service.createOffice(
          'user-1',
          { acceptTerms: true, name: 'Buyootna Support' },
          file,
        ),
      ).rejects.toMatchObject(reserved);
      expect(mockStorage.uploadFile).not.toHaveBeenCalled();
      expect(mockPrismaService.identity.create).not.toHaveBeenCalled();
    });

    it('refuses it in the shared persona create (direct company/office signup)', async () => {
      await expect(
        service.createProviderPersonaInTx(
          mockPrismaService as never,
          IdentityType.OFFICE,
          'user-1',
          { name: 'إدارة بيوتنا' },
          { isActive: true },
        ),
      ).rejects.toMatchObject(reserved);
      expect(mockPrismaService.identity.create).not.toHaveBeenCalled();
    });

    it('allows a business name with words of its own', async () => {
      mockPrismaService.identity.create.mockResolvedValue({ id: 'identity-c' });
      await service.createCompany('user-1', {
        acceptTerms: true,
        name: 'عقارات بيوتنا الكويت',
        specialty: 'x',
      });
      expect(mockPrismaService.identity.create).toHaveBeenCalled();
    });

    it('refuses a rename to a reserved name on edit profile', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue({
        id: 'identity-o',
        userId: 'user-1',
        type: IdentityType.OFFICE,
        officeData: { id: 'od-1', name: 'مكتب الخليج' },
      });
      await expect(
        service.update('user-1', 'identity-o', { name: 'BUYOOTNA' }),
      ).rejects.toMatchObject(reserved);
      expect(
        mockPrismaService.officeIdentityData.update,
      ).not.toHaveBeenCalled();
    });

    it('lets a profile already named so keep its name and save the rest', async () => {
      mockPrismaService.identity.findFirst.mockResolvedValue({
        id: 'identity-i',
        userId: 'user-1',
        type: IdentityType.INDIVIDUAL,
        individualData: { id: 'id-1', name: 'بيوتنا' },
      });
      mockPrismaService.individualIdentityData.update.mockResolvedValue({});
      await service.update('user-1', 'identity-i', { name: 'بيوتنا' });
      expect(
        mockPrismaService.individualIdentityData.update,
      ).toHaveBeenCalled();
    });
  });
});
