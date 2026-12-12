import { CompanyClientStatus } from '@prisma/client';

import { PrismaService } from '../../core/prisma/prisma.service';
import { notBlockedUserWhere } from '../blocks/block.rules';
import { contactPhoneOf } from '../identities/utils/contact-phone.util';
import type { ClientBook } from './company-clients.book';
import {
  kuwaitMonthStart,
  PERSONA_SELECT,
  personaName,
  personaPhoto,
} from './company-clients.view';
import { CandidatesDto, ListClientsDto } from './dto/clients.dto';

/** The client list with its cards, and the «اصدار فاتورة» picker. */
export class ClientsList {
  constructor(
    private readonly prisma: PrismaService,
    private readonly book: ClientBook,
  ) {}

  /** The list with its four cards (frames 11168-31629, 11168-31723). */
  async list(identityId: string, query: ListClientsDto, now = new Date()) {
    await this.book.companyOf(identityId);
    // Business Stories A3: one list's members
    const all = await this.book.rows(
      identityId,
      query.listId
        ? { listMemberships: { some: { listId: query.listId } } }
        : {},
    );
    const monthStart = kuwaitMonthStart(now);
    const stats = {
      total: all.length,
      newThisMonth: all.filter((r) => r.createdAt >= monthStart).length,
      withActiveRequests: all.filter((r) => r.activeRequests > 0).length,
      external: all.filter((r) => r.isExternal).length,
    };

    const q = query.search?.trim().toLowerCase();
    const status: Partial<Record<string, CompanyClientStatus>> = {
      active: CompanyClientStatus.ACTIVE,
      external: CompanyClientStatus.EXTERNAL,
      featured: CompanyClientStatus.FEATURED,
    };
    const wanted = status[query.filter ?? 'all'];
    const items = all
      .filter((r) => !wanted || r.status === wanted)
      .filter(
        (r) =>
          !q ||
          [r.name, r.internalName, r.phone, r.email].some((v) =>
            v?.toLowerCase().includes(q),
          ),
      )
      .sort((a, b) => {
        // Pinned first (latest pin on top)
        if (a.pinnedAt || b.pinnedAt) {
          if (!a.pinnedAt) return 1;
          if (!b.pinnedAt) return -1;
          return b.pinnedAt.getTime() - a.pinnedAt.getTime();
        }
        if (query.sort === 'newest')
          return b.createdAt.getTime() - a.createdAt.getTime();
        if (query.sort === 'oldest')
          return a.createdAt.getTime() - b.createdAt.getTime();
        return b.lastDealtAt.getTime() - a.lastDealtAt.getTime();
      });
    return { stats, items };
  }

  /**
   * The «اصدار فاتورة» picker (frames 11059-14230, 11057-13426): the list,
   * plus personas the company dealt with that aren't in it yet («+»).
   */
  async candidates(identityId: string, query: CandidatesDto) {
    const company = await this.book.companyOf(identityId);
    const [listed, dealt] = await Promise.all([
      this.book.rows(identityId),
      this.book.dealtWith(identityId),
    ]);
    const inList = new Set(
      listed.flatMap((r) => (r.clientIdentityId ? [r.clientIdentityId] : [])),
    );
    const others = [
      ...new Set([...dealt.withRequest, ...dealt.lastInvoice.keys()]),
    ].filter((id) => !inList.has(id) && id !== identityId);
    const personas = others.length
      ? await this.prisma.identity.findMany({
          where: {
            id: { in: others },
            user: {
              isDisabled: false,
              isBlocked: false,
              ...notBlockedUserWhere(company.userId),
            },
          },
          select: PERSONA_SELECT,
        })
      : [];
    // Their requests and invoices, as on a list row («2 فاتورة · 3 طلبات»)
    const act = await this.book.activity(
      identityId,
      personas.map((p) => ({ id: p.id, clientIdentityId: p.id })),
    );

    const items = [
      ...listed.map((r) => ({
        clientId: r.id,
        identityId: r.clientIdentityId,
        name: r.name,
        internalName: r.internalName,
        avatarUrl: r.avatarUrl,
        phone: r.phone,
        email: r.email,
        isExternal: r.isExternal,
        inList: true,
        hasRequest: r.requestsCount > 0,
        requestsCount: r.requestsCount,
        invoicesCount: r.invoicesCount,
        lastDealtAt: r.lastDealtAt,
        lastInvoiceAt: r.clientIdentityId
          ? (dealt.lastInvoice.get(r.clientIdentityId) ?? null)
          : null,
      })),
      ...personas.map((p) => {
        const a = act.get(p.id) ?? { requests: [], invoices: [] };
        const dates = [...a.requests, ...a.invoices].map((x) =>
          x.createdAt.getTime(),
        );
        return {
          clientId: null,
          identityId: p.id,
          name: personaName(p),
          internalName: null,
          avatarUrl: personaPhoto(p),
          phone: contactPhoneOf(p, p.user),
          email: p.user.email,
          isExternal: false,
          inList: false,
          hasRequest: dealt.withRequest.has(p.id),
          requestsCount: a.requests.length,
          invoicesCount: a.invoices.length,
          lastDealtAt: dates.length ? new Date(Math.max(...dates)) : null,
          lastInvoiceAt: dealt.lastInvoice.get(p.id) ?? null,
        };
      }),
    ];
    const q = query.search?.trim().toLowerCase();
    return items.filter(
      (c) =>
        !q ||
        [c.name, c.internalName, c.phone, c.email].some((v) =>
          v?.toLowerCase().includes(q),
        ),
    );
  }
}
