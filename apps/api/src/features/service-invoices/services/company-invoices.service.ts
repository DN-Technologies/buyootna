import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CompanyClientStatus, Prisma, RequestStatus } from '@prisma/client';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { CreateCompanyInvoiceDto } from '../../company/dto/create-company-invoice.dto';
import { assertActiveCompanySubscription } from '../../company-subscriptions/company-subscription.rules';
import { assertApprovedProvider } from '../../identities/persona-rules';
import { ListServiceInvoicesDto } from '../dto/list-service-invoices.dto';
import {
  INVOICE_INCLUDE,
  toInvoiceView,
  kuwaitDay,
} from '../service-invoice.view';
import { invoiceListQuery } from './invoice-search';
import { assertClientContact } from '../../company-clients/dto/client-contact';
import { InvoiceDeliveryService } from './invoice-delivery.service';
import { InvoiceNotifierService } from './invoice-notifier.service';

// The name a persona shows: its individual / company / office name
type ClientPersona = {
  individualData: { name: string | null } | null;
  companyData: { name: string } | null;
  officeData: { name: string } | null;
  user: { name: string | null };
};
const PERSONA_NAME_SELECT = {
  individualData: { select: { name: true } },
  companyData: { select: { name: true } },
  officeData: { select: { name: true } },
  user: { select: { name: true } },
} as const;

function personaName(p: ClientPersona): string {
  return (
    p.individualData?.name ||
    p.companyData?.name ||
    p.officeData?.name ||
    p.user.name ||
    'عميل'
  );
}

/**
 * The company's side of فواتير الخدمات: issue an invoice (to a client picked
 * from its accepted requests, or to a name typed for someone outside the
 * app), list what it issued, and mark one paid. Always scoped to the
 * company persona the request is signed in as.
 */
@Injectable()
export class CompanyInvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifier: InvoiceNotifierService,
    private readonly delivery: InvoiceDeliveryService,
  ) {}

  private async companyOf(identityId: string) {
    const identity = await this.prisma.identity.findUnique({
      where: { id: identityId },
      include: { companyData: true },
    });
    if (!identity || identity.type !== 'COMPANY' || !identity.companyData) {
      throw new NotFoundException('الملف الشخصي للشركة غير موجود');
    }
    return identity;
  }

  /** The accepted request this company may invoice, with its client. */
  private async acceptedRequest(requestId: string, companyIdentityId: string) {
    const request = await this.prisma.companyRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        status: true,
        acceptedByIdentityId: true,
        clientIdentityId: true,
        clientIdentity: {
          select: {
            individualData: { select: { name: true } },
            companyData: { select: { name: true } },
            officeData: { select: { name: true } },
            user: { select: { name: true } },
          },
        },
      },
    });
    if (
      !request ||
      request.status !== RequestStatus.ACCEPTED ||
      request.acceptedByIdentityId !== companyIdentityId
    ) {
      throw new BadRequestException('يمكن إصدار الفاتورة فقط لطلب قبلته شركتك');
    }
    return request;
  }

  /**
   * Who the invoice is for. A «قائمة العملاء» entry (persona or outside
   * client), a persona the company dealt with, the client of a linked
   * request (older app builds), or a name (and contact) typed for someone
   * outside the app.
   */
  private async resolveClient(
    identityId: string,
    dto: CreateCompanyInvoiceDto,
  ) {
    const persona = { select: PERSONA_NAME_SELECT } as const;
    if (dto.clientId) {
      const entry = await this.prisma.companyClient.findFirst({
        where: { id: dto.clientId, companyIdentityId: identityId },
        include: { clientIdentity: persona },
      });
      if (!entry)
        throw new BadRequestException('العميل غير موجود في قائمة عملائك');
      return {
        companyClientId: entry.id,
        clientIdentityId: entry.clientIdentityId,
        name: entry.clientIdentity
          ? personaName(entry.clientIdentity)
          : entry.name,
        phone: entry.clientIdentityId ? null : (dto.clientPhone ?? entry.phone),
        email: entry.clientIdentityId ? null : (dto.clientEmail ?? entry.email),
      };
    }
    if (dto.identityId) {
      if (!(await this.dealtWith(identityId, dto.identityId))) {
        throw new BadRequestException(
          'يمكن إصدار الفاتورة فقط لعميل تعاملت معه',
        );
      }
      const p = await this.prisma.identity.findUnique({
        where: { id: dto.identityId },
        select: PERSONA_NAME_SELECT,
      });
      if (!p) throw new BadRequestException('العميل غير موجود');
      const entry = await this.prisma.companyClient.findUnique({
        where: {
          companyIdentityId_clientIdentityId: {
            companyIdentityId: identityId,
            clientIdentityId: dto.identityId,
          },
        },
        select: { id: true },
      });
      return {
        companyClientId: entry?.id ?? null,
        clientIdentityId: dto.identityId,
        name: personaName(p),
        phone: null,
        email: null,
      };
    }
    if (dto.requestId) {
      const request = await this.acceptedRequest(dto.requestId, identityId);
      return {
        companyClientId: null,
        clientIdentityId: request.clientIdentityId,
        name: personaName(request.clientIdentity),
        phone: null,
        email: null,
      };
    }
    // Outside the app
    if (dto.clientPhone || dto.clientEmail) {
      assertClientContact(dto.clientPhone, dto.clientEmail);
    }
    let companyClientId: string | null = null;
    if (dto.saveToClients && dto.clientName?.trim()) {
      assertClientContact(dto.clientPhone, dto.clientEmail);
      const existing = await this.prisma.companyClient.findFirst({
        where: {
          companyIdentityId: identityId,
          clientIdentityId: null,
          OR: [
            ...(dto.clientPhone ? [{ phone: dto.clientPhone }] : []),
            ...(dto.clientEmail ? [{ email: dto.clientEmail }] : []),
          ],
        },
        select: { id: true },
      });
      companyClientId =
        existing?.id ??
        (
          await this.prisma.companyClient.create({
            data: {
              companyIdentityId: identityId,
              name: dto.clientName.trim(),
              phone: dto.clientPhone ?? null,
              email: dto.clientEmail ?? null,
              status: CompanyClientStatus.EXTERNAL,
            },
            select: { id: true },
          })
        ).id;
    }
    return {
      companyClientId,
      clientIdentityId: null,
      name: dto.clientName?.trim() ?? '',
      phone: dto.clientPhone ?? null,
      email: dto.clientEmail ?? null,
    };
  }

  /** A persona sent this company a request, had one accepted by it, or got its invoice. */
  private async dealtWith(identityId: string, personaId: string) {
    const [request, invoice] = await Promise.all([
      this.prisma.companyRequest.findFirst({
        where: {
          clientIdentityId: personaId,
          OR: [
            { targetIdentityId: identityId },
            { acceptedByIdentityId: identityId },
          ],
        },
        select: { id: true },
      }),
      this.prisma.companyInvoice.findFirst({
        where: { identityId, clientIdentityId: personaId },
        select: { id: true },
      }),
    ]);
    return !!request || !!invoice;
  }

  async create(identityId: string, dto: CreateCompanyInvoiceDto) {
    const company = await this.companyOf(identityId);
    await assertApprovedProvider(this.prisma, identityId);
    await assertActiveCompanySubscription(this.prisma, identityId);

    const client = await this.resolveClient(identityId, dto);
    // A linked request («ربط بطلب خدمة», optional): accepted or completed
    // by this company, and the chosen client's own
    if (dto.requestId) {
      const request = await this.acceptedRequest(dto.requestId, identityId);
      if (
        client.clientIdentityId &&
        request.clientIdentityId !== client.clientIdentityId
      ) {
        throw new BadRequestException('الطلب لا يخص هذا العميل');
      }
      if (!client.clientIdentityId) {
        throw new BadRequestException('لا يمكن ربط طلب بعميل من خارج التطبيق');
      }
    }
    // «الاسم في الفاتورة»: typed, else the client's name
    const clientName = dto.clientName?.trim() || client.name;
    if (!clientName) {
      throw new BadRequestException('اسم العميل مطلوب');
    }
    // Compared as Kuwait calendar days: due the same day is fine
    if (
      dto.dueDate &&
      kuwaitDay(new Date(dto.dueDate)) < kuwaitDay(new Date(dto.issueDate))
    ) {
      throw new BadRequestException(
        'تاريخ الاستحقاق يجب ألا يسبق تاريخ الاصدار',
      );
    }

    // Server-side totals -- the client's numbers are never trusted
    const subtotal = dto.items.reduce(
      (sum, item) => sum + item.price * item.qty,
      0,
    );
    const discount = Math.min(dto.discount ?? 0, subtotal);
    const total = subtotal - discount;
    const outside = !client.clientIdentityId;

    const invoice = await this.prisma.companyInvoice.create({
      data: {
        identityId,
        invoiceNo: await this.generateInvoiceNo(),
        clientName,
        clientIdentityId: client.clientIdentityId,
        companyClientId: client.companyClientId,
        requestId: dto.requestId ?? null,
        title: dto.title,
        warrantyMonths: dto.warrantyMonths,
        issueDate: new Date(dto.issueDate),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        project: dto.project || null,
        clientLocation: dto.clientLocation || null,
        clientPhone: outside ? client.phone : null,
        clientEmail: outside ? client.email : null,
        // The private link («buyootna.cloud/invoice/<code>») an outside
        // client opens; long and random, so it can't be guessed
        publicToken: outside ? randomBytes(24).toString('base64url') : null,
        items: dto.items as unknown as Prisma.InputJsonValue,
        subtotal,
        discount,
        total,
      },
      include: INVOICE_INCLUDE,
    });

    // A persona gets it in فواتير الخدمات (with or without a request); an
    // outside client by email / SMS when the company chose to send it
    void this.notifier.notify(invoice, company.companyData!.name, 'issued');
    const sent =
      outside && (dto.send?.email || dto.send?.sms)
        ? await this.delivery.send(invoice, company.companyData!.name, dto.send)
        : { email: 'skipped' as const, sms: 'skipped' as const };
    return { success: true, invoice: toInvoiceView(invoice), sent };
  }

  /** «حذف» in the invoice details: cancelled and kept; never a paid one. */
  async cancel(identityId: string, invoiceId: string) {
    const company = await this.companyOf(identityId);
    const invoice = await this.prisma.companyInvoice.findFirst({
      where: { id: invoiceId, identityId },
      include: INVOICE_INCLUDE,
    });
    if (!invoice) throw new NotFoundException('الفاتورة غير موجودة');
    if (invoice.paidAt) {
      throw new BadRequestException('لا يمكن حذف فاتورة مدفوعة');
    }
    if (invoice.cancelledAt) return toInvoiceView(invoice);
    const cancelled = await this.prisma.companyInvoice.update({
      where: { id: invoice.id },
      data: { cancelledAt: new Date(), status: 'CANCELLED' },
      include: INVOICE_INCLUDE,
    });
    void this.notifier.notify(
      cancelled,
      company.companyData!.name,
      'cancelled',
    );
    return toInvoiceView(cancelled);
  }

  /** «متبقي N رسالة»: the SMS left in the company's current period. */
  async smsAllowance(identityId: string) {
    await this.companyOf(identityId);
    const allowance = await this.delivery.smsAllowance(identityId);
    return {
      total: allowance.total,
      used: allowance.used,
      remaining: allowance.remaining,
      periodEndsAt: allowance.periodEndsAt,
      available: allowance.available,
    };
  }

  /** The clients this company can invoice: its accepted requests. */
  async invoiceableRequests(identityId: string) {
    await this.companyOf(identityId);
    const requests = await this.prisma.companyRequest.findMany({
      where: {
        acceptedByIdentityId: identityId,
        status: RequestStatus.ACCEPTED,
      },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        updatedAt: true,
        completedAt: true,
        clientIdentityId: true,
        clientIdentity: {
          select: {
            individualData: { select: { name: true } },
            companyData: { select: { name: true } },
            officeData: { select: { name: true } },
            user: { select: { name: true } },
          },
        },
      },
    });
    return requests.map((r) => ({
      requestId: r.id,
      title: r.title,
      clientName: personaName(r.clientIdentity),
      acceptedAt: r.updatedAt,
      // «طلب الخدمة المرتبط»: whose request it is, and «مكتمل»
      clientIdentityId: r.clientIdentityId,
      completedAt: r.completedAt,
    }));
  }

  async list(identityId: string, query: ListServiceInvoicesDto = {}) {
    await this.companyOf(identityId);
    const { where, orderBy } = invoiceListQuery(
      query.search,
      query.sort,
      'client',
    );
    const invoices = await this.prisma.companyInvoice.findMany({
      // Cancelled («حذف») invoices leave the company's lists (owner, Q14)
      where: { ...where, identityId, cancelledAt: null },
      orderBy,
      include: INVOICE_INCLUDE,
    });
    return invoices.map(toInvoiceView);
  }

  /** Records that the client paid; a second call changes nothing. */
  async markPaid(identityId: string, invoiceId: string) {
    const company = await this.companyOf(identityId);
    const invoice = await this.prisma.companyInvoice.findFirst({
      where: { id: invoiceId, identityId },
      include: INVOICE_INCLUDE,
    });
    if (!invoice) throw new NotFoundException('الفاتورة غير موجودة');
    if (invoice.paidAt) return toInvoiceView(invoice);

    const paid = await this.prisma.companyInvoice.update({
      where: { id: invoice.id },
      data: { paidAt: new Date(), status: 'PAID' },
      include: INVOICE_INCLUDE,
    });
    void this.notifier.notify(paid, company.companyData!.name, 'paid');
    return toInvoiceView(paid);
  }

  /**
   * A unique INV-YYYY-NNNNNN number from the year's invoice count, retrying
   * on the (unlikely) collision with a concurrent invoice.
   */
  private async generateInvoiceNo(): Promise<string> {
    const year = new Date().getFullYear();
    for (let attempt = 0; attempt < 5; attempt++) {
      const count = await this.prisma.companyInvoice.count({
        where: { invoiceNo: { startsWith: `INV-${year}-` } },
      });
      const candidate = `INV-${year}-${String(count + 1 + attempt).padStart(6, '0')}`;
      const exists = await this.prisma.companyInvoice.findUnique({
        where: { invoiceNo: candidate },
      });
      if (!exists) return candidate;
    }
    // Fall back to a random suffix after repeated collisions
    return `INV-${year}-${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}`;
  }
}
