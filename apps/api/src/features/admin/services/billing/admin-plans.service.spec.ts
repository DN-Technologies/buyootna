import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminPlansService } from './admin-plans.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { PlansService } from '../../../plans/plans.service';
import { NotificationsService } from '../../../notifications/notifications.service';
import { AdminAuditLogService } from '../audit/admin-audit-log.service';
import { PushService } from '../../../../core/push/push.service';
import { MailService } from '../../../../core/mail/mail.service';

describe('AdminPlansService', () => {
  let service: AdminPlansService;
  let prisma: {
    plan: { findUnique: jest.Mock; findFirst: jest.Mock };
    userPlanSlot: {
      create: jest.Mock;
      findFirst: jest.Mock;
      updateMany: jest.Mock;
    };
    user: { findUnique: jest.Mock; update: jest.Mock };
    identity: { findMany: jest.Mock; findFirst: jest.Mock };
    session: { findMany: jest.Mock };
  };
  let push: { sendToTokens: jest.Mock };
  let mail: { sendMail: jest.Mock };
  let plansService: { getAccountWallet: jest.Mock };
  let notifications: { create: jest.Mock };
  let auditLog: { log: jest.Mock };

  beforeEach(async () => {
    prisma = {
      plan: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'plan-1',
          name: 'الباقة الذهبية',
          maxActiveAds: 5,
        }),
        findFirst: jest.fn().mockResolvedValue({ id: 'default-plan' }),
      },
      userPlanSlot: {
        create: jest.fn().mockResolvedValue({ id: 'slot-1' }),
        findFirst: jest.fn().mockResolvedValue(null),
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      user: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ email: 'user@example.com', name: 'سارة' }),
        update: jest.fn().mockResolvedValue({}),
      },
      // The account's personas: credits land on the individual by default
      identity: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'identity-company', type: 'COMPANY' },
          { id: 'identity-individual', type: 'INDIVIDUAL' },
        ]),
        findFirst: jest.fn().mockResolvedValue({ id: 'identity-company' }),
      },
      session: {
        findMany: jest
          .fn()
          .mockResolvedValue([
            { pushToken: 'ExponentPushToken[a]' },
            { pushToken: null },
          ]),
      },
    };
    push = { sendToTokens: jest.fn().mockResolvedValue(undefined) };
    mail = { sendMail: jest.fn().mockResolvedValue({ success: true }) };
    plansService = {
      getAccountWallet: jest.fn().mockResolvedValue({ freeAdsRemaining: 0 }),
    };
    notifications = { create: jest.fn().mockResolvedValue({ id: 'notif-1' }) };
    auditLog = { log: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminPlansService,
        { provide: PrismaService, useValue: prisma },
        { provide: PlansService, useValue: plansService },
        { provide: NotificationsService, useValue: notifications },
        { provide: AdminAuditLogService, useValue: auditLog },
        { provide: PushService, useValue: push },
        { provide: MailService, useValue: mail },
      ],
    }).compile();

    service = module.get<AdminPlansService>(AdminPlansService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getWallet', () => {
    it("returns the whole account's wallet (every persona)", async () => {
      await service.getWallet('user-1');
      expect(plansService.getAccountWallet).toHaveBeenCalledWith('user-1');
    });
  });

  describe('changePlan', () => {
    it('throws NotFoundException when the plan does not exist', async () => {
      prisma.plan.findUnique.mockResolvedValue(null);
      await expect(
        service.changePlan('user-1', { planId: 'missing' }, 'admin-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('creates a new active slot defaulting adsRemaining to the plan max', async () => {
      await service.changePlan('user-1', { planId: 'plan-1' }, 'admin-1');

      expect(prisma.userPlanSlot.create).toHaveBeenCalledWith({
        data: {
          planId: 'plan-1',
          identityId: 'identity-individual',
          userId: 'user-1',
          adsRemaining: 5,
          status: 'ACTIVE',
        },
      });
    });

    it('makes the new plan the one the account shows (as an app purchase does)', async () => {
      await service.changePlan('user-1', { planId: 'plan-1' }, 'admin-1');

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { activePlanId: 'plan-1' },
      });
    });

    it('credits the persona the admin picked, if it belongs to the user', async () => {
      await service.changePlan(
        'user-1',
        { planId: 'plan-1', identityId: 'identity-company' },
        'admin-1',
      );

      expect(prisma.identity.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'identity-company', userId: 'user-1' },
        }),
      );
      const [createArg] = prisma.userPlanSlot.create.mock.calls[0] as [
        { data: { identityId: string } },
      ];
      expect(createArg.data.identityId).toBe('identity-company');
    });

    it("refuses a persona that isn't the user's", async () => {
      prisma.identity.findFirst.mockResolvedValue(null);
      await expect(
        service.changePlan(
          'user-1',
          { planId: 'plan-1', identityId: 'someone-else' },
          'admin-1',
        ),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.userPlanSlot.create).not.toHaveBeenCalled();
    });

    it('honors an explicit adsRemaining override', async () => {
      await service.changePlan(
        'user-1',
        { planId: 'plan-1', adsRemaining: 2 },
        'admin-1',
      );

      expect(prisma.userPlanSlot.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ adsRemaining: 2 }),
        }),
      );
    });

    it('logs PLAN_CHANGED against the user', async () => {
      await service.changePlan('user-1', { planId: 'plan-1' }, 'admin-1');

      expect(auditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorAdminId: 'admin-1',
          action: 'PLAN_CHANGED',
          targetUserId: 'user-1',
        }),
      );
    });
  });

  describe('grantExceptionalFeature', () => {
    const TYPES: Record<string, string> = {
      'identity-individual': 'INDIVIDUAL',
      'identity-company': 'COMPANY',
    };
    beforeEach(() => {
      prisma.identity.findFirst.mockImplementation(
        ({ where }: { where: { id: string } }) =>
          Promise.resolve(
            TYPES[where.id] ? { id: where.id, type: TYPES[where.id] } : null,
          ),
      );
    });

    it('creates a slot with adsCount when provided, reusing the current plan', async () => {
      prisma.userPlanSlot.findFirst.mockResolvedValue({ planId: 'plan-9' });

      await service.grantExceptionalFeature(
        'user-1',
        { adsCount: 3 },
        'admin-1',
      );

      expect(prisma.userPlanSlot.create).toHaveBeenCalledWith({
        data: {
          planId: 'plan-9',
          identityId: 'identity-individual',
          userId: 'user-1',
          adsRemaining: 3,
          status: 'ACTIVE',
          expiresAt: null,
          perkMaxImagesPerAd: null,
          perkDurationDays: null,
          perkPrioritySearch: null,
          perkFeatured: null,
          perksUntil: null,
        },
      });
      // Nothing to add to the packages already in use
      expect(prisma.userPlanSlot.updateMany).not.toHaveBeenCalled();
    });

    it('«الاعلانات المميزة»: a second credit whose ads publish featured', async () => {
      prisma.userPlanSlot.findFirst.mockResolvedValue({ planId: 'plan-9' });

      await service.grantExceptionalFeature(
        'user-1',
        { adsCount: 3, featuredAdsCount: 2 },
        'admin-1',
      );

      expect(prisma.userPlanSlot.create).toHaveBeenCalledTimes(2);
      expect(prisma.userPlanSlot.create).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          data: expect.objectContaining({ adsRemaining: 3, perkFeatured: null }),
        }),
      );
      expect(prisma.userPlanSlot.create).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          data: expect.objectContaining({
            planId: 'plan-9',
            adsRemaining: 2,
            perkFeatured: true,
          }),
        }),
      );
    });

    it('featured ads alone: only the featured credit', async () => {
      prisma.userPlanSlot.findFirst.mockResolvedValue({ planId: 'plan-9' });

      await service.grantExceptionalFeature(
        'user-1',
        { featuredAdsCount: 1 },
        'admin-1',
      );

      expect(prisma.userPlanSlot.create).toHaveBeenCalledTimes(1);
      expect(prisma.userPlanSlot.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ adsRemaining: 1, perkFeatured: true }),
        }),
      );
    });

    it('falls back to the default active plan when the user has no slot history', async () => {
      await service.grantExceptionalFeature(
        'user-1',
        { adsCount: 1 },
        'admin-1',
      );
      expect(prisma.userPlanSlot.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ planId: 'default-plan' }),
        }),
      );
    });

    it('gives the new ads and the packages in use the benefits, until the chosen day', async () => {
      prisma.userPlanSlot.updateMany.mockResolvedValue({ count: 2 });
      const res = await service.grantExceptionalFeature(
        'user-1',
        {
          identityId: 'identity-company',
          adsCount: 2,
          photosCount: 15,
          durationDays: 60,
          priorityVisibility: true,
          featuredResultsVisibility: true,
          expiryDate: '2099-03-12',
        },
        'admin-1',
      );
      const perks = {
        perkMaxImagesPerAd: 15,
        perkDurationDays: 60,
        perkPrioritySearch: true,
        perkFeatured: true,
        perksUntil: new Date('2099-03-13T00:00:00.000Z'),
      };
      expect(prisma.userPlanSlot.updateMany).toHaveBeenCalledWith({
        where: expect.objectContaining({
          identityId: 'identity-company',
          status: 'ACTIVE',
        }),
        data: perks,
      });
      expect(prisma.userPlanSlot.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          identityId: 'identity-company',
          adsRemaining: 2,
          expiresAt: new Date('2099-03-13T00:00:00.000Z'),
          ...perks,
        }),
      });
      expect(res).toEqual({
        message: 'تم منح المميزات الاستثنائية بنجاح',
        upgradedPackages: 2,
      });
    });

    it('turned-off switches grant nothing (never take a plan benefit away)', async () => {
      await service.grantExceptionalFeature(
        'user-1',
        {
          photosCount: 8,
          priorityVisibility: false,
          featuredResultsVisibility: false,
        },
        'admin-1',
      );
      expect(prisma.userPlanSlot.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            perkMaxImagesPerAd: 8,
            perkPrioritySearch: null,
            perkFeatured: null,
          }),
        }),
      );
    });

    it('refuses an expiry date in the past', async () => {
      await expect(
        service.grantExceptionalFeature(
          'user-1',
          { adsCount: 1, expiryDate: '2020-01-01' },
          'admin-1',
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.userPlanSlot.create).not.toHaveBeenCalled();
    });

    it('does not notify when neither channel is requested', async () => {
      await service.grantExceptionalFeature(
        'user-1',
        { adsCount: 1 },
        'admin-1',
      );
      expect(notifications.create).not.toHaveBeenCalled();
      expect(push.sendToTokens).not.toHaveBeenCalled();
      expect(mail.sendMail).not.toHaveBeenCalled();
    });

    it("«داخل التطبيق»: in-app notice and a push to the account's phones", async () => {
      await service.grantExceptionalFeature(
        'user-1',
        { identityId: 'identity-company', adsCount: 2, notifyApp: true },
        'admin-1',
      );
      const body = 'قامت الإدارة بمنح حسابك مميزات استثنائية 2 إعلان.';
      expect(notifications.create).toHaveBeenCalledWith(
        expect.objectContaining({
          identityId: 'identity-company',
          body,
          data: { route: '/company-account-balance', popup: true },
        }),
      );
      expect(push.sendToTokens).toHaveBeenCalledWith(['ExponentPushToken[a]'], {
        title: 'مميزات استثنائية',
        body,
        data: {
          type: 'ADMIN_CUSTOM_MESSAGE',
          route: '/company-account-balance',
          identityId: 'identity-company',
          popup: true,
        },
      });
      expect(mail.sendMail).not.toHaveBeenCalled();
    });

    it('opens «رصيد الحساب» for an individual or office persona', async () => {
      await service.grantExceptionalFeature(
        'user-1',
        { adsCount: 1, notifyApp: true },
        'admin-1',
      );
      expect(push.sendToTokens).toHaveBeenCalledWith(
        ['ExponentPushToken[a]'],
        expect.objectContaining({
          data: expect.objectContaining({
            route: '/account-balance',
            identityId: 'identity-individual',
          }),
        }),
      );
    });

    it('«البريد الالكتروني»: emails what was granted', async () => {
      await service.grantExceptionalFeature(
        'user-1',
        { adsCount: 3, photosCount: 12, notifyEmail: true },
        'admin-1',
      );
      expect(mail.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'مميزات استثنائية',
          html: expect.stringContaining('حتى 12 صورة لكل إعلان'),
        }),
      );
      expect(notifications.create).not.toHaveBeenCalled();
    });

    it('skips the email for an account without one', async () => {
      prisma.user.findUnique.mockResolvedValue({ email: null, name: 'x' });
      await service.grantExceptionalFeature(
        'user-1',
        { adsCount: 1, notifyEmail: true },
        'admin-1',
      );
      expect(mail.sendMail).not.toHaveBeenCalled();
    });

    it('still grants when the push or the email fails', async () => {
      push.sendToTokens.mockRejectedValue(new Error('expo down'));
      mail.sendMail.mockRejectedValue(new Error('resend down'));
      await expect(
        service.grantExceptionalFeature(
          'user-1',
          { adsCount: 1, notifyApp: true, notifyEmail: true },
          'admin-1',
        ),
      ).resolves.toEqual(
        expect.objectContaining({
          message: 'تم منح المميزات الاستثنائية بنجاح',
        }),
      );
      expect(prisma.userPlanSlot.create).toHaveBeenCalled();
    });

    it('logs EXCEPTIONAL_FEATURE_GRANTED with the form fields as metadata', async () => {
      await service.grantExceptionalFeature(
        'user-1',
        { photosCount: 10, priorityVisibility: true },
        'admin-1',
      );

      expect(auditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorAdminId: 'admin-1',
          action: 'EXCEPTIONAL_FEATURE_GRANTED',
          targetUserId: 'user-1',
          metadata: expect.objectContaining({
            photosCount: 10,
            priorityVisibility: true,
            upgradedPackages: 0,
          }),
        }),
      );
    });
  });
});
