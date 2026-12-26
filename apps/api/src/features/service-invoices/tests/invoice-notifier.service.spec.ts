import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { InvoiceNotifierService } from '../services/invoice-notifier.service';

describe('InvoiceNotifierService', () => {
  it('the notice and the push both point at the invoice and its persona', async () => {
    const prisma = {
      identity: { findUnique: jest.fn().mockResolvedValue({ userId: 'u1' }) },
      session: { findMany: jest.fn().mockResolvedValue([{ pushToken: 't1' }]) },
    };
    const notifications = { create: jest.fn() };
    const push = { sendToTokens: jest.fn() };
    const service = new InvoiceNotifierService(
      prisma as unknown as PrismaService,
      notifications as unknown as NotificationsService,
      push as unknown as PushService,
    );

    await service.notify(
      { id: 'inv-1', invoiceNo: 'INV-1', clientIdentityId: 'person-1' },
      'دار العقار',
      'issued',
    );

    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'SERVICE_INVOICE',
        identityId: 'person-1',
        data: { invoiceId: 'inv-1' },
      }),
    );
    expect(push.sendToTokens).toHaveBeenCalledWith(
      ['t1'],
      expect.objectContaining({
        data: {
          type: 'SERVICE_INVOICE',
          route: '/service-invoices?invoiceId=inv-1',
          identityId: 'person-1',
          invoiceId: 'inv-1',
        },
      }),
    );
  });
});
