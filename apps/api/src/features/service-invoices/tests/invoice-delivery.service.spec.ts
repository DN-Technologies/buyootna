import { NotFoundException } from '@nestjs/common';
import { MailService } from '../../../core/mail/mail.service';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { TwilioService } from '../../../core/twilio/twilio.service';
import { PublicInvoicesController } from '../public-invoices.controller';
import {
  DAILY_INVOICE_EMAILS,
  InvoiceDeliveryService,
  invoicePublicUrl,
} from '../services/invoice-delivery.service';

// Outside clients get the private link by email and/or SMS; SMS comes out
// of the plan's allowance (owner, Q10, Q21-Q25)

// A mock's argument, typed (no `any` in assertions)
const argOf = <T = Record<string, unknown>>(
  mock: jest.Mock,
  call = 0,
  index = 0,
) => (mock.mock.calls as unknown[][])[call][index] as T;

describe('InvoiceDeliveryService', () => {
  const prisma = {
    companySubscription: { findFirst: jest.fn() },
    companyInvoice: {
      count: jest.fn().mockResolvedValue(0),
      update: jest.fn(),
    },
    $executeRaw: jest.fn(),
  };
  const mail = { sendMail: jest.fn().mockResolvedValue({ success: true }) };
  const twilio = {
    canSendText: true,
    sendSms: jest.fn().mockResolvedValue({ success: true }),
  };
  const service = new InvoiceDeliveryService(
    prisma as unknown as PrismaService,
    mail as unknown as MailService,
    twilio as unknown as TwilioService,
  );
  const invoice = {
    id: 'inv-1',
    invoiceNo: 'INV-2026-000005',
    identityId: 'co-1',
    clientName: 'ابراهيم',
    total: 9500,
    clientPhone: '99887766',
    clientEmail: 'ib@example.com',
    publicToken: 'A'.repeat(32),
  };
  const period = (used: number, allowance: number) => ({
    id: 'sub-1',
    smsUsed: used,
    endsAt: new Date('2027-03-01'),
    companyPlan: { smsInvoiceAllowance: allowance },
  });

  beforeEach(() => {
    jest.clearAllMocks();
    twilio.canSendText = true;
    prisma.companyInvoice.count.mockResolvedValue(0);
  });

  it('reads the allowance of the current period (trial / none: 0)', async () => {
    prisma.companySubscription.findFirst.mockResolvedValueOnce(period(12, 30));
    expect(await service.smsAllowance('co-1')).toMatchObject({
      total: 30,
      used: 12,
      remaining: 18,
      available: true,
    });
    prisma.companySubscription.findFirst.mockResolvedValueOnce({
      ...period(0, 0),
      companyPlan: null,
    });
    expect(await service.smsAllowance('co-1')).toMatchObject({
      total: 0,
      remaining: 0,
    });
    prisma.companySubscription.findFirst.mockResolvedValueOnce(null);
    expect(await service.smsAllowance('co-1')).toMatchObject({
      periodId: null,
      remaining: 0,
    });
  });

  it('sends both with the private link, and records it', async () => {
    prisma.companySubscription.findFirst.mockResolvedValue(period(0, 30));
    prisma.$executeRaw.mockResolvedValue(1);
    const result = await service.send(invoice, 'المجد', {
      email: true,
      sms: true,
    });
    expect(result).toEqual({ email: 'sent', sms: 'sent' });
    const link = invoicePublicUrl(invoice.publicToken);
    expect(link).toBe(`https://buyootna.cloud/invoice/${'A'.repeat(32)}`);
    expect(argOf(mail.sendMail)).toMatchObject({
      to: 'ib@example.com',
      subject: 'فاتورة INV-2026-000005 من المجد',
    });
    expect(argOf<{ html: string }>(mail.sendMail).html).toContain(link);
    expect(twilio.sendSms).toHaveBeenCalledWith(
      '99887766',
      expect.stringContaining(link),
    );
    expect(argOf<string>(twilio.sendSms, 0, 1)).toContain('9,500.000 د.ك');
    expect(prisma.companyInvoice.update).toHaveBeenCalledWith({
      where: { id: 'inv-1' },
      data: { sentVia: ['email', 'sms'], sendErrors: undefined },
    });
  });

  it('no SMS once the allowance is used up (taken in one statement)', async () => {
    prisma.companySubscription.findFirst.mockResolvedValue(period(30, 30));
    prisma.$executeRaw.mockResolvedValue(0);
    const result = await service.send(invoice, 'المجد', { sms: true });
    expect(result.sms).toBe('no_allowance');
    expect(twilio.sendSms).not.toHaveBeenCalled();
  });

  it('a failed SMS goes back to the allowance and is recorded', async () => {
    prisma.companySubscription.findFirst.mockResolvedValue(period(3, 30));
    prisma.$executeRaw.mockResolvedValue(1);
    twilio.sendSms.mockRejectedValueOnce(new Error('twilio down'));
    const result = await service.send(invoice, 'المجد', { sms: true });
    expect(result.sms).toBe('failed');
    // take + give back
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(2);
    expect(argOf<{ data: unknown }>(prisma.companyInvoice.update).data).toEqual(
      {
        sentVia: [],
        sendErrors: { sms: 'twilio down' },
      },
    );
  });

  it('no SMS when no sender is configured', async () => {
    twilio.canSendText = false;
    prisma.companySubscription.findFirst.mockResolvedValue(period(0, 30));
    expect((await service.send(invoice, 'المجد', { sms: true })).sms).toBe(
      'failed',
    );
    expect(prisma.$executeRaw).not.toHaveBeenCalled();
  });

  it(`stops emails after ${DAILY_INVOICE_EMAILS} a day`, async () => {
    prisma.companyInvoice.count.mockResolvedValue(DAILY_INVOICE_EMAILS);
    expect((await service.send(invoice, 'المجد', { email: true })).email).toBe(
      'limit',
    );
    expect(mail.sendMail).not.toHaveBeenCalled();
  });

  it('skips a channel without its contact', async () => {
    const result = await service.send(
      { ...invoice, clientPhone: null },
      'المجد',
      { email: true, sms: true },
    );
    expect(result).toEqual({ email: 'sent', sms: 'skipped' });
  });
});

describe('PublicInvoicesController', () => {
  const prisma = { companyInvoice: { findUnique: jest.fn() } };
  const controller = new PublicInvoicesController(
    prisma as unknown as PrismaService,
  );

  it('shows the invoice for its code, without the delivery details', async () => {
    prisma.companyInvoice.findUnique.mockResolvedValue({
      id: 'inv-1',
      invoiceNo: 'INV-1',
      identityId: 'co-1',
      clientName: 'ابراهيم',
      clientIdentityId: null,
      clientIdentity: null,
      title: 'x',
      warrantyMonths: null,
      issueDate: new Date(),
      dueDate: null,
      project: null,
      clientLocation: null,
      items: [],
      subtotal: 0,
      discount: 0,
      total: 0,
      paidAt: null,
      cancelledAt: new Date(),
      createdAt: new Date(),
      clientPhone: '99887766',
      clientEmail: 'ib@example.com',
      publicToken: 'B'.repeat(32),
      sentVia: ['sms'],
      identity: {
        companyData: { name: 'المجد', logoUrl: null, specialty: null },
      },
    });
    const view = await controller.get('B'.repeat(32));
    expect(view).toMatchObject({
      invoiceNo: 'INV-1',
      paymentStatus: 'CANCELLED',
    });
    expect(view).not.toHaveProperty('publicUrl');
    expect(view).not.toHaveProperty('clientPhone');
    expect(view).not.toHaveProperty('sentVia');
  });

  it('unknown or malformed codes are not found', async () => {
    prisma.companyInvoice.findUnique.mockResolvedValue(null);
    await expect(controller.get('C'.repeat(32))).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(controller.get('short')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
