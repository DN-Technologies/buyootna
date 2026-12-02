import { Injectable, Logger } from '@nestjs/common';
import { MailService } from '../../../core/mail/mail.service';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { TwilioService } from '../../../core/twilio/twilio.service';

// Invoice emails a company may send in a day (Kuwait time): an abuse guard;
// email has no plan allowance (owner, Q23)
export const DAILY_INVOICE_EMAILS = 50;

const DAY_MS = 86_400_000;
const KUWAIT_MS = 3 * 3_600_000;

/** The private page an outside client opens (apps/web/landing /invoice/<code>). */
export const invoicePublicUrl = (token: string) =>
  `${(process.env.PUBLIC_SITE_URL ?? 'https://buyootna.cloud').replace(/\/$/, '')}/invoice/${token}`;

export type SendOutcome =
  'sent' | 'failed' | 'skipped' | 'no_allowance' | 'limit';

export interface SmsAllowance {
  // The company's current period (null: none, or the trial: 0 messages)
  periodId: string | null;
  total: number;
  used: number;
  remaining: number;
  periodEndsAt: Date | null;
  // Whether texts can go out at all (TWILIO_SMS_FROM configured)
  available: boolean;
}

/**
 * Sends an invoice to a client outside the app, by email and/or SMS (the
 * company's choice), each carrying the private link. SMS comes out of the
 * plan's allowance for the current period (Buyootna pays Twilio). Never
 * throws: the invoice is already saved; the result says what went.
 */
@Injectable()
export class InvoiceDeliveryService {
  private readonly logger = new Logger(InvoiceDeliveryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly twilio: TwilioService,
  ) {}

  /** The current paid period's SMS allowance (owner: 30 / 75 / 180; trial 0). */
  async smsAllowance(
    identityId: string,
    now = new Date(),
  ): Promise<SmsAllowance> {
    const period = await this.prisma.companySubscription.findFirst({
      where: { identityId, startsAt: { lte: now }, endsAt: { gt: now } },
      orderBy: { startsAt: 'desc' },
      select: {
        id: true,
        smsUsed: true,
        endsAt: true,
        companyPlan: { select: { smsInvoiceAllowance: true } },
      },
    });
    const total = period?.companyPlan?.smsInvoiceAllowance ?? 0;
    const used = period?.smsUsed ?? 0;
    return {
      periodId: period?.id ?? null,
      total,
      used,
      remaining: Math.max(0, total - used),
      periodEndsAt: period?.endsAt ?? null,
      available: this.twilio.canSendText,
    };
  }

  /** Takes one SMS from the period, only while some are left (one statement, no race). */
  private async takeSms(periodId: string): Promise<boolean> {
    const taken = await this.prisma.$executeRaw`
      UPDATE "CompanySubscription" s
      SET "smsUsed" = s."smsUsed" + 1
      FROM "CompanyPlan" p
      WHERE s."id" = ${periodId}
        AND p."id" = s."companyPlanId"
        AND s."smsUsed" < p."smsInvoiceAllowance"`;
    return taken === 1;
  }

  private async giveSmsBack(periodId: string) {
    await this.prisma.$executeRaw`
      UPDATE "CompanySubscription" SET "smsUsed" = GREATEST("smsUsed" - 1, 0)
      WHERE "id" = ${periodId}`;
  }

  /** Invoice emails this company sent today (Kuwait time). */
  private async emailsToday(identityId: string, now: Date) {
    const dayStart = new Date(
      Math.floor((now.getTime() + KUWAIT_MS) / DAY_MS) * DAY_MS - KUWAIT_MS,
    );
    return this.prisma.companyInvoice.count({
      where: {
        identityId,
        createdAt: { gte: dayStart },
        sentVia: { has: 'email' },
      },
    });
  }

  async send(
    invoice: {
      id: string;
      invoiceNo: string;
      identityId: string;
      clientName: string;
      total: number;
      clientPhone: string | null;
      clientEmail: string | null;
      publicToken: string | null;
    },
    companyName: string,
    choice: { email?: boolean; sms?: boolean },
    now = new Date(),
  ): Promise<{ email: SendOutcome; sms: SendOutcome }> {
    const result: { email: SendOutcome; sms: SendOutcome } = {
      email: 'skipped',
      sms: 'skipped',
    };
    if (!invoice.publicToken) return result;
    const link = invoicePublicUrl(invoice.publicToken);
    const amount = `${invoice.total.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} د.ك`;
    const sentVia: string[] = [];
    const errors: Record<string, string> = {};

    if (choice.email && invoice.clientEmail) {
      if (
        (await this.emailsToday(invoice.identityId, now)) >=
        DAILY_INVOICE_EMAILS
      ) {
        result.email = 'limit';
      } else {
        try {
          await this.mail.sendMail({
            to: invoice.clientEmail,
            subject: `فاتورة ${invoice.invoiceNo} من ${companyName}`,
            html: invoiceEmailHtml(
              invoice.clientName,
              companyName,
              invoice.invoiceNo,
              amount,
              link,
            ),
          });
          result.email = 'sent';
          sentVia.push('email');
        } catch (err) {
          result.email = 'failed';
          errors.email = (err as Error).message;
        }
      }
    }

    if (choice.sms && invoice.clientPhone) {
      const allowance = await this.smsAllowance(invoice.identityId, now);
      if (!allowance.available) {
        result.sms = 'failed';
        errors.sms = 'SMS sender not configured';
      } else if (
        !allowance.periodId ||
        !(await this.takeSms(allowance.periodId))
      ) {
        result.sms = 'no_allowance';
      } else {
        try {
          await this.twilio.sendSms(
            invoice.clientPhone,
            `فاتورة ${invoice.invoiceNo} من ${companyName} بقيمة ${amount}:\n${link}`,
          );
          result.sms = 'sent';
          sentVia.push('sms');
        } catch (err) {
          // Not sent: the message goes back to the allowance
          await this.giveSmsBack(allowance.periodId);
          result.sms = 'failed';
          errors.sms = (err as Error).message;
        }
      }
    }

    try {
      await this.prisma.companyInvoice.update({
        where: { id: invoice.id },
        data: {
          sentVia,
          sendErrors: Object.keys(errors).length ? errors : undefined,
        },
      });
    } catch (err) {
      this.logger.error(
        `Recording delivery of ${invoice.id} failed`,
        err as Error,
      );
    }
    return result;
  }
}

const escapeHtml = (v: string) =>
  v
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function invoiceEmailHtml(
  clientName: string,
  companyName: string,
  invoiceNo: string,
  amount: string,
  link: string,
) {
  return `<div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; color: #111111; line-height: 1.8">
  <p>مرحباً ${escapeHtml(clientName)}،</p>
  <p>أصدرت <b>${escapeHtml(companyName)}</b> لك الفاتورة <b>${escapeHtml(invoiceNo)}</b> بقيمة <b>${escapeHtml(amount)}</b>.</p>
  <p><a href="${escapeHtml(link)}" style="display: inline-block; background: #15304D; color: #FFFFFF; padding: 10px 22px; border-radius: 22px; text-decoration: none">عرض الفاتورة</a></p>
  <p style="color: #6B6A6A; font-size: 12px">تم إصدار الفاتورة عبر منصة بيوتنا | Buyootna</p>
</div>`;
}
