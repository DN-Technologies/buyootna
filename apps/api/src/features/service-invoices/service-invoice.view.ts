import type { Prisma } from '@prisma/client';
import { createHash } from 'crypto';
import { invoicePublicUrl } from './services/invoice-delivery.service';

// What every invoice view needs: the invoice plus the issuing company's
// header (name, logo, specialty) and the client persona's name
export const INVOICE_INCLUDE = {
  identity: {
    select: {
      companyData: { select: { name: true, logoUrl: true, specialty: true } },
    },
  },
  // «نوع العميل» on the invoice
  clientIdentity: { select: { type: true } },
} satisfies Prisma.CompanyInvoiceInclude;

export type InvoiceWithCompany = Prisma.CompanyInvoiceGetPayload<{
  include: typeof INVOICE_INCLUDE;
}>;

export interface InvoiceItemView {
  name: string;
  price: number;
  qty: number;
}

const CLIENT_TYPE: Record<string, string> = {
  INDIVIDUAL: 'فرد',
  COMPANY: 'شركة',
  OFFICE: 'مكتب',
};

/**
 * «رقم العميل» (CUS-00248): the same number for the same client of a company,
 * from their persona, or from the typed name for a client outside the app.
 */
export function clientNumber(invoice: {
  identityId: string;
  clientIdentityId: string | null;
  clientName: string;
}): string {
  const key = invoice.clientIdentityId
    ? `p:${invoice.clientIdentityId}`
    : `n:${invoice.identityId}:${(invoice.clientName ?? '').trim().toLowerCase()}`;
  const n =
    parseInt(createHash('sha1').update(key).digest('hex').slice(0, 8), 16) %
    100000;
  return `CUS-${String(n).padStart(5, '0')}`;
}

const DAY_MS = 86_400_000;
// Kuwait is UTC+3 all year (no daylight saving)
const KUWAIT_OFFSET_MS = 3 * 3_600_000;

/** The Kuwait calendar day a moment falls on, as a day number. */
export function kuwaitDay(date: Date): number {
  return Math.floor((date.getTime() + KUWAIT_OFFSET_MS) / DAY_MS);
}

/**
 * «حالة الفاتورة»: paid; overdue once its due day has ended in Kuwait (due
 * today is still waiting — owner saw «متأخرة» on the due day); or waiting.
 */
export function invoiceStatus(
  invoice: {
    paidAt: Date | null;
    dueDate: Date | null;
    cancelledAt?: Date | null;
  },
  now = new Date(),
): 'PAID' | 'OVERDUE' | 'PENDING' | 'CANCELLED' {
  // «حذف» by the company: «ملغاة» (owner, Q14)
  if (invoice.cancelledAt) return 'CANCELLED';
  if (invoice.paidAt) return 'PAID';
  if (invoice.dueDate && kuwaitDay(now) > kuwaitDay(invoice.dueDate))
    return 'OVERDUE';
  return 'PENDING';
}

/** The shape the app reads, for the client and the company alike. */
export function toInvoiceView(invoice: InvoiceWithCompany) {
  const company = invoice.identity.companyData;
  return {
    id: invoice.id,
    invoiceNo: invoice.invoiceNo,
    title: invoice.title,
    clientName: invoice.clientName,
    // Whether the invoice reaches a client's account in the app
    linkedToClient: !!invoice.clientIdentityId,
    warrantyMonths: invoice.warrantyMonths,
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate,
    project: invoice.project,
    clientLocation: invoice.clientLocation,
    // «عميل خارجي»: typed by name, not one of the app's accounts
    clientType: invoice.clientIdentity
      ? (CLIENT_TYPE[invoice.clientIdentity.type] ?? 'فرد')
      : 'عميل خارجي',
    clientNo: clientNumber(invoice),
    paymentStatus: invoiceStatus(invoice),
    cancelledAt: invoice.cancelledAt,
    // A client outside the app: their contact, the private link and how it
    // went (email / sms)
    clientPhone: invoice.clientPhone,
    clientEmail: invoice.clientEmail,
    publicUrl: invoice.publicToken
      ? invoicePublicUrl(invoice.publicToken)
      : null,
    sentVia: invoice.sentVia ?? [],
    items: (invoice.items ?? []) as unknown as InvoiceItemView[],
    subtotal: invoice.subtotal,
    discount: invoice.discount,
    total: invoice.total,
    paidAt: invoice.paidAt,
    createdAt: invoice.createdAt,
    company: {
      name: company?.name ?? '',
      logoUrl: company?.logoUrl ?? null,
      specialty: company?.specialty ?? null,
    },
  };
}

export type InvoiceView = ReturnType<typeof toInvoiceView>;

/**
 * The page an outside client opens from the private link (no sign-in): the
 * invoice as printed, nothing about the company's own notes or other
 * invoices, and not the link or delivery details.
 */
export function toPublicInvoiceView(invoice: InvoiceWithCompany) {
  const view: Partial<InvoiceView> = { ...toInvoiceView(invoice) };
  delete view.publicUrl;
  delete view.sentVia;
  delete view.linkedToClient;
  delete view.clientEmail;
  delete view.clientPhone;
  return view;
}
