import { AdminAdNoticeService } from './admin-ad-notice.service';
import type { PrismaService } from '../../../../core/prisma/prisma.service';
import type { PushService } from '../../../../core/push/push.service';
import type { MailService } from '../../../../core/mail/mail.service';
import type { NotificationsService } from '../../../notifications/notifications.service';

describe('AdminAdNoticeService (D33)', () => {
  const setup = () => {
    const prisma = {
      session: {
        findMany: jest.fn().mockResolvedValue([{ pushToken: 'tok-1' }]),
      },
      user: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ email: 'owner@example.com', name: 'سارة' }),
      },
    };
    const notifications = { create: jest.fn().mockResolvedValue({}) };
    const push = { sendToTokens: jest.fn().mockResolvedValue(undefined) };
    const mail = { sendMail: jest.fn().mockResolvedValue(undefined) };
    const service = new AdminAdNoticeService(
      prisma as unknown as PrismaService,
      notifications as unknown as NotificationsService,
      push as unknown as PushService,
      mail as unknown as MailService,
    );
    return { service, prisma, notifications, push, mail };
  };

  const base = {
    action: 'HIDDEN' as const,
    ownerUserId: 'owner-1',
    identityId: 'identity-1',
    referenceNumber: 649780494,
  };

  it('sends nothing when no channel is ticked', async () => {
    const { service, notifications, mail, push } = setup();
    await service.notifyOwner({ ...base, channels: {} });
    expect(notifications.create).not.toHaveBeenCalled();
    expect(push.sendToTokens).not.toHaveBeenCalled();
    expect(mail.sendMail).not.toHaveBeenCalled();
  });

  it('sends the in-app notice and push to the owning persona, with the reason', async () => {
    const { service, notifications, push, mail } = setup();
    await service.notifyOwner({
      ...base,
      reason: 'صور مخالفة',
      channels: { notifyApp: true },
    });

    expect(notifications.create).toHaveBeenCalledWith({
      userId: 'owner-1',
      identityId: 'identity-1',
      type: 'ADMIN_CUSTOM_MESSAGE',
      title: 'تم إخفاء إعلانك',
      body: 'أخفت إدارة بيوتنا إعلانك رقم #649780494، فلم يعد ظاهراً للمستخدمين. السبب: صور مخالفة',
    });
    expect(push.sendToTokens).toHaveBeenCalledWith(
      ['tok-1'],
      expect.objectContaining({ title: 'تم إخفاء إعلانك' }),
    );
    expect(mail.sendMail).not.toHaveBeenCalled();
  });

  it('emails the owner with the reason escaped', async () => {
    const { service, mail, notifications } = setup();
    await service.notifyOwner({
      ...base,
      action: 'DELETED',
      reason: '<b>x</b>',
      channels: { notifyEmail: true },
    });

    expect(notifications.create).not.toHaveBeenCalled();
    const sent = mail.sendMail.mock.calls[0][0];
    expect(sent.to).toBe('owner@example.com');
    expect(sent.subject).toBe('تم حذف إعلانك');
    expect(sent.html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(sent.html).not.toContain('<b>x</b>');
  });

  it('skips email for an account without one, and never throws', async () => {
    const { service, prisma, mail, notifications } = setup();
    prisma.user.findUnique.mockResolvedValue({ email: null, name: null });
    notifications.create.mockRejectedValue(new Error('db down'));

    await expect(
      service.notifyOwner({
        ...base,
        action: 'REPUBLISHED',
        channels: { notifyApp: true, notifyEmail: true },
      }),
    ).resolves.toBeUndefined();
    expect(mail.sendMail).not.toHaveBeenCalled();
  });
});
