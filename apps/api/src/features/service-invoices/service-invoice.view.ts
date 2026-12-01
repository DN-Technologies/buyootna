import type { Prisma } from '@prisma/client';
import { createHash } from 'crypto';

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

/** «حالة الفاتورة»: paid, past its due date, or waiting. */
export function invoiceStatus(
  invoice: { paidAt: Date | null; dueDate: Date | null },
  now = new Date(),
): 'PAID' | 'OVERDUE' | 'PENDING' {
  if (invoice.paidAt) return 'PAID';
  if (invoice.dueDate && invoice.dueDate < now) return 'OVERDUE';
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
