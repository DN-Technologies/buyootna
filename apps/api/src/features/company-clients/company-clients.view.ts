import { Prisma, RequestStatus } from '@prisma/client';

import { realPhoto } from '../../core/utils/avatar';
import { contactPhoneOf } from '../identities/utils/contact-phone.util';

// Enough for any company's book; the list is sorted and searched here
export const MAX_CLIENTS = 2000;

// What a persona shows: its name, photo and contact
export const PERSONA_SELECT = {
  id: true,
  type: true,
  useAccountPhone: true,
  contactPhone: true,
  individualData: { select: { name: true, avatarUrl: true } },
  companyData: { select: { name: true, logoUrl: true } },
  officeData: { select: { name: true, logoUrl: true } },
  user: {
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      isDisabled: true,
      isBlocked: true,
    },
  },
} satisfies Prisma.IdentitySelect;
export type Persona = Prisma.IdentityGetPayload<{
  select: typeof PERSONA_SELECT;
}>;

export function personaName(p: Persona): string {
  return (
    p.individualData?.name ||
    p.companyData?.name ||
    p.officeData?.name ||
    p.user.name ||
    'عميل'
  );
}
export function personaPhoto(p: Persona): string | null {
  return (
    realPhoto(
      p.individualData?.avatarUrl ??
        p.companyData?.logoUrl ??
        p.officeData?.logoUrl,
    ) ?? null
  );
}

/** «لديهم طلبات نشطة»: waiting, answered, or accepted and not finished. */
export const isActiveRequest = (r: {
  status: RequestStatus;
  completedAt: Date | null;
}) =>
  r.status === RequestStatus.PENDING ||
  r.status === RequestStatus.RESPONDED ||
  (r.status === RequestStatus.ACCEPTED && !r.completedAt);

/** The first day of this month in Kuwait (UTC+3), as a moment. */
export function kuwaitMonthStart(now: Date): Date {
  const k = new Date(now.getTime() + 3 * 3_600_000);
  return new Date(
    Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), 1) - 3 * 3_600_000,
  );
}

export const CLIENT_REQUEST_SELECT = {
  id: true,
  title: true,
  category: true,
  location: true,
  priceRange: true,
  status: true,
  completedAt: true,
  createdAt: true,
  // «3 مرفقات» on the card
  images: true,
  // This company's answer (a request it answered reads «تم الرد»)
  offers: { select: { status: true, providerIdentityId: true } },
} satisfies Prisma.CompanyRequestSelect;
export type ClientRequestRow = Prisma.CompanyRequestGetPayload<{
  select: typeof CLIENT_REQUEST_SELECT;
}>;

export type Activity = {
  requests: {
    status: RequestStatus;
    completedAt: Date | null;
    createdAt: Date;
  }[];
  invoices: { total: number; createdAt: Date }[];
};

export type ClientEntryWithPersona = Prisma.CompanyClientGetPayload<{
  include: { clientIdentity: { select: typeof PERSONA_SELECT } };
}>;

/** One client as the list, the page and the menus show it. */
export function toClientRow(entry: ClientEntryWithPersona, act: Activity) {
  const p = entry.clientIdentity;
  const dates = [
    entry.createdAt,
    ...act.requests.map((r) => r.createdAt),
    ...act.invoices.map((i) => i.createdAt),
  ];
  return {
    id: entry.id,
    clientIdentityId: entry.clientIdentityId,
    isExternal: !entry.clientIdentityId,
    name: p ? personaName(p) : entry.name,
    internalName: entry.internalName,
    color: entry.color,
    status: entry.status,
    pinned: !!entry.pinnedAt,
    avatarUrl: p ? personaPhoto(p) : null,
    phone: p ? contactPhoneOf(p, p.user) : entry.phone,
    email: p ? p.user.email : entry.email,
    requestsCount: act.requests.length,
    activeRequests: act.requests.filter(isActiveRequest).length,
    completedRequests: act.requests.filter((r) => !!r.completedAt).length,
    invoicesCount: act.invoices.length,
    invoicesTotal: act.invoices.reduce((sum, i) => sum + i.total, 0),
    lastDealtAt: new Date(Math.max(...dates.map((d) => d.getTime()))),
    createdAt: entry.createdAt,
    pinnedAt: entry.pinnedAt,
  };
}
