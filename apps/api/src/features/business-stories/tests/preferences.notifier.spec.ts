import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { PushService } from '../../../core/push/push.service';
import type { NotificationsService } from '../../notifications/notifications.service';
import {
  PreferencesNotifier,
  SHARE_NOTICE_GAP_MS,
} from '../preferences/preferences.notifier';

const NOW = new Date('2026-12-18T10:00:00.000Z');

function setup(entry: { id: string } | null) {
  const prisma = {
    companyClient: { findFirst: jest.fn().mockResolvedValue(entry) },
    session: { findMany: jest.fn().mockResolvedValue([{ pushToken: 't1' }]) },
  };
  const notifications = { create: jest.fn().mockResolvedValue({}) };
  const push = { sendToTokens: jest.fn().mockResolvedValue(undefined) };
  const notifier = new PreferencesNotifier(
    prisma as unknown as PrismaService,
    notifications as unknown as NotificationsService,
    push as unknown as PushService,
  );
  return { prisma, notifications, push, notifier };
}

const params = (lastSharedAt: Date | null = null) => ({
  businessIdentityId: 'biz',
  businessUserId: 'u-biz',
  customerIdentityId: 'cust',
  customerName: 'سارة',
  lastSharedAt,
  now: NOW,
});

describe('PreferencesNotifier (D1)', () => {
  it('a client in the book: opens their page', async () => {
    const { notifications, push, notifier } = setup({ id: 'c1' });
    await notifier.shared(params());
    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u-biz',
        identityId: 'biz',
        type: 'PREFERENCES_SHARED',
        title: 'شارك عميل تفضيلاته معك',
        data: {
          route: '/company-client/c1',
          clientId: 'c1',
          customerId: 'cust',
        },
      }),
    );
    expect(push.sendToTokens).toHaveBeenCalledWith(
      ['t1'],
      expect.objectContaining({
        data: {
          type: 'PREFERENCES_SHARED',
          route: '/company-client/c1',
          identityId: 'biz',
        },
      }),
    );
  });

  it('not in the book: opens what they shared', async () => {
    const { notifications, notifier } = setup(null);
    await notifier.shared(params());
    const [[sent]] = notifications.create.mock.calls as [
      [{ data: unknown; body: string }],
    ];
    expect(sent.data).toEqual({
      route: '/shared-preferences/cust',
      clientId: null,
      customerId: 'cust',
    });
    expect(sent.body).toContain('قرر إضافته إلى قائمة العملاء');
  });

  it('sharing again within a day says nothing', async () => {
    const { notifications, push, notifier } = setup({ id: 'c1' });
    await notifier.shared(
      params(new Date(NOW.getTime() - SHARE_NOTICE_GAP_MS + 1000)),
    );
    expect(notifications.create).not.toHaveBeenCalled();
    expect(push.sendToTokens).not.toHaveBeenCalled();
  });

  it('after a day it notifies again', async () => {
    const { notifications, notifier } = setup({ id: 'c1' });
    await notifier.shared(
      params(new Date(NOW.getTime() - SHARE_NOTICE_GAP_MS)),
    );
    expect(notifications.create).toHaveBeenCalled();
  });

  it('never throws', async () => {
    const { notifications, notifier } = setup({ id: 'c1' });
    notifications.create.mockRejectedValue(new Error('db down'));
    await expect(notifier.shared(params())).resolves.toBeUndefined();
  });
});
