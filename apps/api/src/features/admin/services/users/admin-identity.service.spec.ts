import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminIdentityService } from './admin-identity.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { NotificationsService } from '../../../notifications/notifications.service';
import { MailService } from '../../../../core/mail/mail.service';
import { AdminAuditLogService } from '../audit/admin-audit-log.service';
import { VerificationReviewService } from '../../../identities/verification/verification-review.service';
import { VerificationNotifierService } from '../../../identities/verification/verification-notifier.service';
import { PushService } from '../../../../core/push/push.service';

interface MockPrismaService {
  identity: {
    findUnique: jest.Mock;
  };
  companyIdentityData: {
    update: jest.Mock;
  };
  officeIdentityData: {
    update: jest.Mock;
  };
  reviewRequest: {
    create: jest.Mock;
  };
  session: {
    findMany: jest.Mock;
    findFirst: jest.Mock;
  };
}

interface MockNotificationsService {
  create: jest.Mock;
}

interface MockMailService {
  sendMail: jest.Mock;
}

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

describe('AdminIdentityService', () => {
  let service: AdminIdentityService;
  let prisma: MockPrismaService;
  let notifications: MockNotificationsService;
  let mail: MockMailService;
  let auditLog: { log: jest.Mock };
  let verification: { approve: jest.Mock; requestChanges: jest.Mock };
  let push: { sendToTokens: jest.Mock };

  beforeEach(async () => {
    prisma = {
      identity: {
        findUnique: jest.fn(),
      },
      companyIdentityData: {
        update: jest.fn(),
      },
      officeIdentityData: {
        update: jest.fn(),
      },
      reviewRequest: {
        create: jest.fn().mockResolvedValue({ id: 'review-request-1' }),
      },
      session: {
        findMany: jest.fn().mockResolvedValue([{ pushToken: 'expo-token-1' }]),
        // userLanguage: no device language known, so Arabic
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };
    push = { sendToTokens: jest.fn().mockResolvedValue(undefined) };

    notifications = {
      create: jest.fn().mockResolvedValue({ id: 'notif-1' }),
    };

    mail = {
      sendMail: jest.fn().mockResolvedValue({ success: true }),
    };

    auditLog = { log: jest.fn().mockResolvedValue(undefined) };
    // No «طلب التوثيق» unless a test says so
    verification = {
      approve: jest.fn().mockResolvedValue(null),
      requestChanges: jest.fn().mockResolvedValue(null),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminIdentityService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
        {
          provide: NotificationsService,
          useValue: notifications,
        },
        {
          provide: MailService,
          useValue: mail,
        },
        {
          provide: AdminAuditLogService,
          useValue: auditLog,
        },
        { provide: VerificationReviewService, useValue: verification },
        { provide: PushService, useValue: push },
        VerificationNotifierService,
      ],
    }).compile();

    service = module.get<AdminIdentityService>(AdminIdentityService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('updateIdentityStatus', () => {
    const companyIdentity = {
      id: 'identity-company-1',
      userId: 'user-1',
      type: 'COMPANY',
      companyData: { id: 'company-data-1' },
      officeData: null,
      user: {
        id: 'user-1',
        email: 'company@example.com',
        name: 'شركة الاختبار',
      },
    };

    it('creates a ReviewRequest with the reason when rejecting with one', async () => {
      prisma.identity.findUnique.mockResolvedValue(companyIdentity);

      await service.updateIdentityStatus(
        'identity-company-1',
        {
          status: 'REJECTED',
          reason: 'الرخصة منتهية الصلاحية',
        },
        'admin-1',
      );

      expect(prisma.reviewRequest.create).toHaveBeenCalledWith({
        data: {
          status: 'REJECTED',
          notes: 'الرخصة منتهية الصلاحية',
          companyIdentityDataId: 'company-data-1',
        },
      });
      expect(auditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorAdminId: 'admin-1',
          action: 'IDENTITY_REJECTED',
          targetType: 'IDENTITY',
          targetId: 'identity-company-1',
          targetUserId: 'user-1',
          metadata: { reason: 'الرخصة منتهية الصلاحية' },
        }),
      );
    });

    it('does not create a ReviewRequest when approving', async () => {
      prisma.identity.findUnique.mockResolvedValue(companyIdentity);

      await service.updateIdentityStatus('identity-company-1', {
        status: 'APPROVED',
      });

      expect(prisma.reviewRequest.create).not.toHaveBeenCalled();
    });

    it('skips the in-app notification when notifyInApp is false', async () => {
      prisma.identity.findUnique.mockResolvedValue(companyIdentity);

      await service.updateIdentityStatus('identity-company-1', {
        status: 'APPROVED',
        notifyInApp: false,
      });

      expect(notifications.create).not.toHaveBeenCalled();
    });

    it('skips the email when notifyEmail is false', async () => {
      prisma.identity.findUnique.mockResolvedValue(companyIdentity);

      await service.updateIdentityStatus('identity-company-1', {
        status: 'APPROVED',
        notifyEmail: false,
      });

      expect(mail.sendMail).not.toHaveBeenCalled();
    });

    it('sends both notification channels by default', async () => {
      prisma.identity.findUnique.mockResolvedValue(companyIdentity);

      await service.updateIdentityStatus('identity-company-1', {
        status: 'APPROVED',
      });

      expect(notifications.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          type: 'IDENTITY_APPROVED',
        }),
      );
      expect(mail.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'company@example.com' }),
      );
    });

    it('still succeeds when the notification email fails to send', async () => {
      prisma.identity.findUnique.mockResolvedValue(companyIdentity);
      mail.sendMail.mockRejectedValueOnce(new Error('Invalid `to` field'));

      await expect(
        service.updateIdentityStatus('identity-company-1', {
          status: 'APPROVED',
        }),
      ).resolves.toBeDefined();
    });
  });

  // «طلب التوثيق»: a company is live from sign-up; the decision is its badge
  describe('a company verification request', () => {
    const company = {
      id: 'identity-company-1',
      userId: 'user-1',
      type: 'COMPANY',
      companyData: { id: 'company-data-1' },
      officeData: null,
      user: { id: 'user-1', email: 'c@example.com', name: 'شركة' },
    };

    it('approving approves its pending request and turns the badge on', async () => {
      prisma.identity.findUnique.mockResolvedValue(company);

      await service.updateIdentityStatus(
        'identity-company-1',
        { status: 'APPROVED' },
        'admin-1',
      );

      expect(verification.approve).toHaveBeenCalledWith(
        'identity-company-1',
        'admin-1',
      );
      expect(prisma.companyIdentityData.update).toHaveBeenCalledWith({
        where: { identityId: 'identity-company-1' },
        data: { status: 'APPROVED', isVerified: true },
      });
      expect(notifications.create).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'حسابك موثق بنجاح' }),
      );
    });

    it('rejecting sends the request back with the reason and keeps the company live', async () => {
      prisma.identity.findUnique.mockResolvedValue(company);
      verification.requestChanges.mockResolvedValue({ id: 'vr-1' });

      await service.updateIdentityStatus(
        'identity-company-1',
        { status: 'REJECTED', reason: 'الصورة غير واضحة' },
        'admin-1',
      );

      expect(verification.requestChanges).toHaveBeenCalledWith(
        'identity-company-1',
        { note: 'الصورة غير واضحة' },
        'admin-1',
      );
      // Never REJECTED: that would take the company off the app
      expect(prisma.companyIdentityData.update).not.toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'REJECTED' }),
        }),
      );
    });

    it('revoking a verified company without a request only drops the badge', async () => {
      prisma.identity.findUnique.mockResolvedValue(company);

      await service.updateIdentityStatus(
        'identity-company-1',
        { status: 'REJECTED' },
        'admin-1',
      );

      expect(prisma.companyIdentityData.update).toHaveBeenCalledWith({
        where: { identityId: 'identity-company-1' },
        data: { isVerified: false },
      });
    });

    // Owner: an office is verified like a company
    describe('an office', () => {
      const office = {
        id: 'identity-office-9',
        userId: 'user-9',
        type: 'OFFICE',
        companyData: null,
        officeData: { id: 'office-data-9' },
        user: { id: 'user-9', email: 'o@example.com', name: 'مكتب' },
      };

      it('approving approves its request, turns the badge on and says «حسابك موثق بنجاح»', async () => {
        prisma.identity.findUnique.mockResolvedValue(office);
        await service.updateIdentityStatus(
          'identity-office-9',
          { status: 'APPROVED' },
          'admin-1',
        );
        expect(verification.approve).toHaveBeenCalledWith(
          'identity-office-9',
          'admin-1',
        );
        expect(prisma.officeIdentityData.update).toHaveBeenCalledWith({
          where: { identityId: 'identity-office-9' },
          data: { status: 'APPROVED', isVerified: true },
        });
        expect(notifications.create).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'حسابك موثق بنجاح',
            data: { route: '/office-more' },
          }),
        );
      });

      it('rejecting sends the request back and keeps the office live', async () => {
        prisma.identity.findUnique.mockResolvedValue(office);
        verification.requestChanges.mockResolvedValue({ id: 'vr-9' });
        await service.updateIdentityStatus(
          'identity-office-9',
          { status: 'REJECTED', reason: 'الصورة غير واضحة' },
          'admin-1',
        );
        expect(verification.requestChanges).toHaveBeenCalledWith(
          'identity-office-9',
          { note: 'الصورة غير واضحة' },
          'admin-1',
        );
        expect(prisma.officeIdentityData.update).not.toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({ status: 'REJECTED' }),
          }),
        );
      });
    });

    it('asks for changes per field', async () => {
      prisma.identity.findUnique.mockResolvedValue(company);

      await service.requestIdentityEdit(
        'identity-company-1',
        { issues: { licenseNumber: 'غير مطابق لصورة الرخصة' } },
        'admin-1',
      );

      expect(verification.requestChanges).toHaveBeenCalledWith(
        'identity-company-1',
        { licenseNumber: 'غير مطابق لصورة الرخصة', note: undefined },
        'admin-1',
      );
      // Figma 10541:181178, then the reasons; tapping opens the form
      expect(notifications.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'طلب مراجعة بيانات توثيق شركتك',
          body: 'بعد مراجعة طلبك من ادارة بيوتنا، تحتاج إلى تحديث بعض البيانات لاستكمال عملية التوثيق.\nرقم الرخصة: غير مطابق لصورة الرخصة',
          data: { route: '/company-verification' },
        }),
      );
      // The push opens the same screen, as the company
      expect(push.sendToTokens).toHaveBeenCalledWith(
        ['expo-token-1'],
        expect.objectContaining({
          data: {
            type: 'IDENTITY_EDIT_REQUESTED',
            route: '/company-verification',
            identityId: 'identity-company-1',
          },
        }),
      );
    });

    it('needs a note or a field to fix', async () => {
      prisma.identity.findUnique.mockResolvedValue(company);
      await expect(
        service.requestIdentityEdit('identity-company-1', {}),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('requestIdentityEdit', () => {
    const officeIdentity = {
      id: 'identity-office-1',
      userId: 'user-2',
      type: 'OFFICE',
      companyData: null,
      officeData: { id: 'office-data-1', status: 'PENDING' },
      user: {
        id: 'user-2',
        email: 'office@example.com',
        name: 'مكتب الاختبار',
      },
    };

    it('creates a PENDING ReviewRequest with the notes and leaves the identity untouched', async () => {
      prisma.identity.findUnique.mockResolvedValue(officeIdentity);

      const result = await service.requestIdentityEdit(
        'identity-office-1',
        { notes: 'يرجى رفع صورة رخصة أوضح' },
        'admin-1',
      );

      expect(prisma.reviewRequest.create).toHaveBeenCalledWith({
        data: {
          status: 'PENDING',
          notes: 'يرجى رفع صورة رخصة أوضح',
          officeIdentityDataId: 'office-data-1',
        },
      });
      expect(auditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorAdminId: 'admin-1',
          action: 'IDENTITY_EDIT_REQUESTED',
          targetType: 'IDENTITY',
          targetId: 'identity-office-1',
          targetUserId: 'user-2',
          metadata: { notes: 'يرجى رفع صورة رخصة أوضح' },
        }),
      );
      expect(prisma.officeIdentityData.update).not.toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('notifies with type IDENTITY_EDIT_REQUESTED by default', async () => {
      prisma.identity.findUnique.mockResolvedValue(officeIdentity);

      await service.requestIdentityEdit('identity-office-1', {
        notes: 'يرجى رفع صورة رخصة أوضح',
      });

      expect(notifications.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-2',
          type: 'IDENTITY_EDIT_REQUESTED',
        }),
      );
      expect(mail.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'office@example.com' }),
      );
    });

    // userLanguage: the language of the user's last-used device
    it('emails a user whose app is in English in English', async () => {
      prisma.identity.findUnique.mockResolvedValue(officeIdentity);
      prisma.session.findFirst.mockResolvedValue({ language: 'en' });

      await service.requestIdentityEdit('identity-office-1', {
        notes: 'يرجى رفع صورة رخصة أوضح',
      });

      const [mailArg] = mail.sendMail.mock.calls[0] as [
        { subject: string; html: string },
      ];
      expect(mailArg.subject).toBe('Changes needed to your office details');
      expect(mailArg.html).toContain('<html lang="en" dir="ltr">');
      expect(mailArg.html).toContain(
        'Please review and update your office details before verification can continue.',
      );
      // The admin's typed notes stay as written
      expect(mailArg.html).toContain('يرجى رفع صورة رخصة أوضح');
    });

    it('throws BadRequestException for an individual identity', async () => {
      prisma.identity.findUnique.mockResolvedValue({
        id: 'identity-ind-1',
        userId: 'user-3',
        type: 'INDIVIDUAL',
        companyData: null,
        officeData: null,
        user: { id: 'user-3', email: 'ind@example.com', name: 'فرد' },
      });

      await expect(
        service.requestIdentityEdit('identity-ind-1', { notes: 'test' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when the identity does not exist', async () => {
      prisma.identity.findUnique.mockResolvedValue(null);

      await expect(
        service.requestIdentityEdit('missing-id', { notes: 'test' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
