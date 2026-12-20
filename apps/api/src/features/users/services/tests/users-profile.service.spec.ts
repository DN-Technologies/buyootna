import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { UsersProfileService } from '../users-profile.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { StorageService } from '../../../../core/storage/storage.service';
import { AccountStateService } from '../account-state.service';

// The subscription gate has its own spec; here every company is subscribed
jest.mock(
  'src/features/company-subscriptions/company-subscription.rules',
  () => ({
    ...jest.requireActual(
      'src/features/company-subscriptions/company-subscription.rules',
    ),
    assertActiveCompanySubscription: jest.fn().mockResolvedValue(undefined),
    hasActiveCompanySubscription: jest.fn().mockResolvedValue(true),
    grantTrialIfNew: jest.fn().mockResolvedValue(undefined),
  }),
);

describe('UsersProfileService', () => {
  let service: UsersProfileService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      user: {
        update: jest.fn().mockResolvedValue({}),
        findUnique: jest.fn().mockResolvedValue({ phone: '+96599998888' }),
      },
      identity: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'identity-1',
          companyData: {},
          officeData: {},
        }),
      },
      companyIdentityData: { update: jest.fn().mockResolvedValue({}) },
      officeIdentityData: { update: jest.fn().mockResolvedValue({}) },
      companyProject: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn().mockResolvedValue({
          id: 'project-1',
          identityId: 'identity-1',
        }),
        delete: jest.fn().mockResolvedValue({}),
        update: jest.fn().mockResolvedValue({ id: 'project-1' }),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersProfileService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
        {
          provide: StorageService,
          useValue: {},
        },
        { provide: AccountStateService, useValue: {} },
      ],
    }).compile();

    service = module.get<UsersProfileService>(UsersProfileService);
    jest.spyOn(service, 'findFullUser').mockResolvedValue({} as any);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('name validation (individual profiles only)', () => {
    it('rejects an individual name containing an emoji', async () => {
      await expect(
        service.updateProfile('user-1', Role.INDIVIDUAL, {
          name: 'Ahmed 🚀',
        } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an individual name containing digits/symbols', async () => {
      await expect(
        service.updateProfile('user-1', Role.INDIVIDUAL, {
          name: 'Ahmed123',
        } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('does not restrict a company name to letters-only', async () => {
      await service.updateProfile('user-1', Role.COMPANY, {
        name: '24/7 Real Estate Co.',
      });

      expect(prisma.companyIdentityData.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ name: '24/7 Real Estate Co.' }),
        }),
      );
    });
  });

  // Owner: a verified company keeps its name and «التخصص»
  // «رسائل بيوتنا الرسمية»: no profile may pose as Buyootna
  describe('reserved names', () => {
    const reserved = {
      response: expect.objectContaining({ code: 'RESERVED_NAME' }) as unknown,
    };

    it.each([
      [Role.INDIVIDUAL, 'بيوتنا'],
      [Role.COMPANY, 'دعم بيوتنا'],
      [Role.OFFICE, 'Buyootna'],
    ])(
      'refuses renaming a %s profile to %s, writing nothing',
      async (role, name) => {
        await expect(
          service.updateProfile('user-1', role, { name } as any),
        ).rejects.toMatchObject(reserved);
        expect(prisma.user.update).not.toHaveBeenCalled();
        expect(prisma.companyIdentityData.update).not.toHaveBeenCalled();
        expect(prisma.officeIdentityData.update).not.toHaveBeenCalled();
      },
    );

    it('keeps «مستخدم بيوتنا», the app default, allowed', async () => {
      prisma.individualIdentityData = {
        update: jest.fn().mockResolvedValue({}),
      };
      prisma.identity.findFirst.mockResolvedValue({
        id: 'identity-1',
        individualData: { name: null },
      });
      await service.updateProfile('user-1', Role.INDIVIDUAL, {
        name: 'مستخدم بيوتنا',
      });
      expect(prisma.user.update).toHaveBeenCalled();
    });

    it('lets a profile already named so save with its name unchanged', async () => {
      prisma.user.findUnique.mockResolvedValue({
        phone: '+96599998888',
        name: 'إدارة بيوتنا',
      });
      await service.updateProfile('user-1', Role.OFFICE, {
        name: 'إدارة بيوتنا',
      });
      expect(prisma.officeIdentityData.update).toHaveBeenCalled();
    });
  });

  describe('a verified company', () => {
    beforeEach(() => {
      prisma.identity.findFirst.mockResolvedValue({
        id: 'identity-1',
        companyData: {
          name: 'البنيان',
          specialty: 'التشطيب',
          isVerified: true,
        },
      });
    });

    it.each([
      ['its name', { name: 'اسم آخر' }],
      ['its specialty', { specialty: 'التنظيف' }],
    ])("can't change %s, and nothing is written", async (_, dto) => {
      await expect(
        service.updateProfile('user-1', Role.COMPANY, dto as any),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'VERIFIED_FIELDS_LOCKED' }),
      });
      expect(prisma.user.update).not.toHaveBeenCalled();
      expect(prisma.companyIdentityData.update).not.toHaveBeenCalled();
    });

    it('saves the rest with the same name and specialty sent back', async () => {
      await service.updateProfile('user-1', Role.COMPANY, {
        name: 'البنيان',
        specialty: 'التشطيب',
        about: 'نبذة',
      });
      expect(prisma.companyIdentityData.update).toHaveBeenCalled();
    });
  });

  describe('phone (a sign-in identifier)', () => {
    it('refuses a new number -- it only changes through the SMS check', async () => {
      const attempt = service.updateProfile('user-1', Role.COMPANY, {
        phone: '55556666',
      });
      await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
      await expect(attempt).rejects.toThrow('يجب التحقق منه');
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('an empty phone means "not sent": no change, no error', async () => {
      await service.updateProfile('user-1', Role.COMPANY, {
        phone: '',
        name: 'شركة',
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { name: 'شركة' },
      });
    });

    it('accepts the unchanged number in another form and leaves it alone', async () => {
      await service.updateProfile('user-1', Role.COMPANY, {
        phone: '99998888',
        name: 'شركة',
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { name: 'شركة' },
      });
    });

    it.each([['PHONE'], [null]])(
      'refuses saving an account that signs in by phone (%s) with no phone',
      async (loginMethod) => {
        prisma.user.findUnique.mockResolvedValue({ phone: null, loginMethod });

        const attempt = service.updateProfile('user-1', Role.INDIVIDUAL, {
          name: 'سالم',
        });

        await expect(attempt).rejects.toMatchObject({
          response: expect.objectContaining({ code: 'PHONE_REQUIRED' }),
        });
        expect(prisma.user.update).not.toHaveBeenCalled();
      },
    );

    // QA: an account registered with an email only could not save its name
    it('saves an email sign-in account that has no phone', async () => {
      prisma.user.findUnique.mockResolvedValue({
        phone: null,
        loginMethod: 'EMAIL',
      });
      prisma.identity.findFirst.mockResolvedValue({
        id: 'identity-1',
        individualData: { name: 'سالم', whatsapp: null, avatarUrl: null },
      });
      prisma.individualIdentityData = {
        update: jest.fn().mockResolvedValue({}),
      };

      await service.updateProfile('user-1', Role.INDIVIDUAL, { name: 'سالم' });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { name: 'سالم' },
      });
    });
  });

  describe('WhatsApp (people only)', () => {
    it.each([Role.COMPANY, Role.OFFICE])(
      'ignores a WhatsApp number from a %s',
      async (role) => {
        await service.updateProfile('user-1', role, {
          name: 'اسم',
          whatsapp: '99998888',
        });

        expect(prisma.user.update).toHaveBeenCalledWith({
          where: { id: 'user-1' },
          data: { name: 'اسم' },
        });
      },
    );
  });

  describe('profile photo (a person)', () => {
    beforeEach(() => {
      prisma.user.findUnique.mockResolvedValue({ phone: '+96599998888' });
      prisma.identity.findFirst.mockResolvedValue({
        id: 'identity-1',
        individualData: {
          name: 'سالم',
          whatsapp: null,
          avatarUrl: 'https://cdn/old.jpg',
        },
      });
      prisma.individualIdentityData = {
        update: jest.fn().mockResolvedValue({}),
      };
    });

    // QA: a new photo didn't reach the avatar pill or the profile switcher,
    // which show the profile's photo, not the account's
    it("saves an uploaded photo's URL on the profile too", async () => {
      await service.updateProfile('user-1', Role.INDIVIDUAL, {
        avatarUrl: 'https://cdn/avatars/new.jpg',
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { avatarUrl: 'https://cdn/avatars/new.jpg' },
      });
      expect(prisma.individualIdentityData.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            avatarUrl: 'https://cdn/avatars/new.jpg',
          }),
        }),
      );
    });

    it("ignores the old app's placeholder, keeping the photo there is", async () => {
      await service.updateProfile('user-1', Role.INDIVIDUAL, {
        name: 'سالم',
        avatarUrl: 'https://via.placeholder.com/150',
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { name: 'سالم' },
      });
      expect(prisma.individualIdentityData.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ avatarUrl: 'https://cdn/old.jpg' }),
        }),
      );
    });
  });

  describe('email (a sign-in identifier)', () => {
    beforeEach(() => {
      prisma.user.findUnique.mockResolvedValue({
        phone: '+96599998888',
        email: 'Salem@Mail.com',
      });
      // An individual save also updates the persona's own row
      prisma.identity.findFirst.mockResolvedValue({
        id: 'identity-1',
        individualData: { name: 'سالم', whatsapp: null, avatarUrl: null },
      });
      prisma.individualIdentityData = {
        update: jest.fn().mockResolvedValue({}),
      };
    });

    it('refuses a new address -- it only changes through the emailed code', async () => {
      const attempt = service.updateProfile('user-1', Role.INDIVIDUAL, {
        email: 'other@mail.com',
      });
      await expect(attempt).rejects.toMatchObject({
        response: { code: 'EMAIL_VERIFICATION_REQUIRED' },
      });
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('accepts the unchanged address in any case and leaves it alone', async () => {
      await service.updateProfile('user-1', Role.INDIVIDUAL, {
        email: ' salem@mail.com ',
        whatsapp: '99998888',
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { whatsapp: '99998888' },
      });
    });

    it('lets a phone sign-in user (no email) save: an empty email is "not sent"', async () => {
      prisma.user.findUnique.mockResolvedValue({
        phone: '+96599998888',
        email: null,
      });

      await service.updateProfile('user-1', Role.INDIVIDUAL, {
        name: 'سالم',
        email: '',
        phone: '99998888',
        whatsapp: '99998888',
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { name: 'سالم', whatsapp: '99998888' },
      });
    });

    // QA: clearing the email in Edit Profile saved "successfully" and the
    // old address came back
    it('removes the address on an explicit null for a phone sign-in account', async () => {
      prisma.user.findUnique.mockResolvedValue({
        phone: '+96599998888',
        email: 'salem@mail.com',
        loginMethod: 'PHONE',
      });

      await service.updateProfile('user-1', Role.INDIVIDUAL, {
        name: 'سالم',
        email: null,
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { name: 'سالم', email: null },
      });
    });

    it.each([['EMAIL'], [null]])(
      'refuses to remove it when the account signs in with it (method %s)',
      async (loginMethod) => {
        prisma.user.findUnique.mockResolvedValue({
          phone: '+96599998888',
          email: 'salem@mail.com',
          loginMethod,
        });

        const attempt = service.updateProfile('user-1', Role.INDIVIDUAL, {
          email: null,
        });

        await expect(attempt).rejects.toMatchObject({
          response: { code: 'EMAIL_REQUIRED' },
        });
        expect(prisma.user.update).not.toHaveBeenCalled();
      },
    );

    it('still treats an empty string as "not sent", never as a removal', async () => {
      prisma.user.findUnique.mockResolvedValue({
        phone: '+96599998888',
        email: 'salem@mail.com',
        loginMethod: 'PHONE',
      });

      await service.updateProfile('user-1', Role.INDIVIDUAL, {
        name: 'سالم',
        email: '',
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { name: 'سالم' },
      });
    });
  });

  describe('listMyProjects / deleteMyProject', () => {
    it('scopes listMyProjects to the caller company identity', async () => {
      await service.listMyProjects('user-1');
      expect(prisma.companyProject.findMany).toHaveBeenCalledWith({
        where: { identityId: 'identity-1' },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('throws when deleting a project owned by a different identity', async () => {
      prisma.companyProject.findUnique.mockResolvedValue({
        id: 'project-1',
        identityId: 'someone-elses-identity',
      });

      await expect(
        service.deleteMyProject('user-1', 'project-1'),
      ).rejects.toThrow();
      expect(prisma.companyProject.delete).not.toHaveBeenCalled();
    });

    it('deletes a project owned by the caller', async () => {
      await service.deleteMyProject('user-1', 'project-1');
      expect(prisma.companyProject.delete).toHaveBeenCalledWith({
        where: { id: 'project-1' },
      });
    });
  });

  describe('editing, hiding and deleting all (معرض الأعمال)', () => {
    it('edits only the fields sent, including حالة ظهور المشروع', async () => {
      await service.updateMyProject('user-1', 'project-1', {
        title: 'فيلا المطلاع',
        isHidden: true,
      });
      expect(prisma.companyProject.update).toHaveBeenCalledWith({
        where: { id: 'project-1' },
        data: { title: 'فيلا المطلاع', isHidden: true },
      });
    });

    it("refuses another company's project with 404", async () => {
      prisma.companyProject.findUnique.mockResolvedValue({
        id: 'project-1',
        identityId: 'someone-elses-identity',
      });
      await expect(
        service.updateMyProject('user-1', 'project-1', { isHidden: true }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.companyProject.update).not.toHaveBeenCalled();
    });

    it('refuses a banned word in the title or description (Guideline 1.2)', async () => {
      await expect(
        service.updateMyProject('user-1', 'project-1', {
          description: 'تشطيب قحبة',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.companyProject.update).not.toHaveBeenCalled();
    });

    it('hides or shows every project of the caller company', async () => {
      await expect(
        service.setAllMyProjectsHidden('user-1', true),
      ).resolves.toEqual({ success: true, updated: 2 });
      expect(prisma.companyProject.updateMany).toHaveBeenCalledWith({
        where: { identityId: 'identity-1' },
        data: { isHidden: true },
      });
    });

    it('deletes every project of the caller company only', async () => {
      await expect(service.deleteAllMyProjects('user-1')).resolves.toEqual({
        success: true,
        deleted: 2,
      });
      expect(prisma.companyProject.deleteMany).toHaveBeenCalledWith({
        where: { identityId: 'identity-1' },
      });
    });

    it('an account with no company has nothing to hide or delete', async () => {
      prisma.identity.findFirst.mockResolvedValue(null);
      await expect(
        service.deleteAllMyProjects('user-1'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.companyProject.deleteMany).not.toHaveBeenCalled();
    });
  });
});
