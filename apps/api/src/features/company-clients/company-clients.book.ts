import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../core/prisma/prisma.service';
import {
  type Activity,
  CLIENT_REQUEST_SELECT,
  MAX_CLIENTS,
  PERSONA_SELECT,
  toClientRow,
} from './company-clients.view';

/**
 * The client book's shared lookups, used by every part of
 * CompanyClientsService: the owning company, its entries and their rows,
 * and what the company dealt with each persona about. Every query is scoped
 * to the company persona, so another company's entry reads as not found.
 */
export class ClientBook {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The company (or, with Business Stories on, the office: the controller's
   * ClientBookGuard decides) that owns the book.
   */
  async companyOf(identityId: string) {
    const identity = await this.prisma.identity.findUnique({
      where: { id: identityId },
      select: { id: true, type: true, userId: true },
    });
    if (
      !identity ||
      (identity.type !== 'COMPANY' && identity.type !== 'OFFICE')
    ) {
      throw new NotFoundException('الملف الشخصي للشركة غير موجود');
    }
    return identity;
  }

  /** This company's requests from these personas (sent to it, or accepted by it). */
  requestsWith(companyId: string, clientIds: string[]) {
    return this.prisma.companyRequest.findMany({
      where: {
        clientIdentityId: { in: clientIds },
        OR: [
          { targetIdentityId: companyId },
          { acceptedByIdentityId: companyId },
        ],
      },
      select: {
        id: true,
        clientIdentityId: true,
        status: true,
        completedAt: true,
        createdAt: true,
      },
    });
  }

  /** Requests and (not cancelled) invoices per client entry. */
  async activity(
    companyId: string,
    entries: { id: string; clientIdentityId: string | null }[],
  ): Promise<Map<string, Activity>> {
    const personaIds = entries.flatMap((e) =>
      e.clientIdentityId ? [e.clientIdentityId] : [],
    );
    const [requests, invoices] = await Promise.all([
      personaIds.length
        ? this.requestsWith(companyId, personaIds)
        : Promise.resolve([]),
      this.prisma.companyInvoice.findMany({
        where: {
          identityId: companyId,
          cancelledAt: null,
          OR: [
            { companyClientId: { in: entries.map((e) => e.id) } },
            ...(personaIds.length
              ? [{ clientIdentityId: { in: personaIds } }]
              : []),
          ],
        },
        select: {
          total: true,
          createdAt: true,
          companyClientId: true,
          clientIdentityId: true,
        },
      }),
    ]);
    const byPersona = new Map(entries.map((e) => [e.clientIdentityId, e.id]));
    const out = new Map<string, Activity>(
      entries.map((e) => [e.id, { requests: [], invoices: [] }]),
    );
    for (const r of requests) {
      const id = byPersona.get(r.clientIdentityId);
      if (id) out.get(id)!.requests.push(r);
    }
    for (const inv of invoices) {
      const id =
        (inv.companyClientId &&
          out.has(inv.companyClientId) &&
          inv.companyClientId) ||
        (inv.clientIdentityId
          ? byPersona.get(inv.clientIdentityId)
          : undefined);
      if (id) out.get(id)!.invoices.push(inv);
    }
    return out;
  }

  async rows(companyId: string, where: Prisma.CompanyClientWhereInput = {}) {
    const entries = await this.prisma.companyClient.findMany({
      where: { companyIdentityId: companyId, ...where },
      include: { clientIdentity: { select: PERSONA_SELECT } },
      take: MAX_CLIENTS,
    });
    const act = await this.activity(companyId, entries);
    return entries.map((e) => toClientRow(e, act.get(e.id)!));
  }

  /** Personas the company dealt with: requests to it / accepted by it, and its invoices. */
  async dealtWith(companyId: string) {
    const [requests, invoices] = await Promise.all([
      this.prisma.companyRequest.findMany({
        where: {
          OR: [
            { targetIdentityId: companyId },
            { acceptedByIdentityId: companyId },
          ],
        },
        select: { clientIdentityId: true },
      }),
      this.prisma.companyInvoice.findMany({
        where: { identityId: companyId, clientIdentityId: { not: null } },
        select: { clientIdentityId: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const withRequest = new Set(requests.map((r) => r.clientIdentityId));
    const lastInvoice = new Map<string, Date>();
    for (const i of invoices) {
      if (!lastInvoice.has(i.clientIdentityId!))
        lastInvoice.set(i.clientIdentityId!, i.createdAt);
    }
    return { withRequest, lastInvoice };
  }

  /**
   * Business Stories C4: the persona is one of this business's leads (it
   * tapped «مهتم», asked for details…). Owner decision 2026-12-08: that
   * counts as dealt with, for adding it to the book.
   */
  async hasLead(companyId: string, personaId: string) {
    const count = await this.prisma.lead.count({
      where: { businessIdentityId: companyId, customerIdentityId: personaId },
    });
    if (count > 0) return true;
    // D1: a customer sharing their saved searches with it counts too
    // (owner, 2026-12-18: «إضافة إلى قائمة العملاء» from what they shared)
    const shares = await this.prisma.preferenceShare.count({
      where: {
        businessIdentityId: companyId,
        customerIdentityId: personaId,
        revokedAt: null,
      },
    });
    return shares > 0;
  }

  /** An outside client of this company with the same phone or email. */
  findExternal(
    identityId: string,
    phone?: string | null,
    email?: string | null,
  ) {
    if (!phone && !email) return Promise.resolve(null);
    return this.prisma.companyClient.findFirst({
      where: {
        companyIdentityId: identityId,
        clientIdentityId: null,
        OR: [...(phone ? [{ phone }] : []), ...(email ? [{ email }] : [])],
      },
    });
  }

  async entryOf(identityId: string, id: string) {
    const entry = await this.prisma.companyClient.findFirst({
      where: { id, companyIdentityId: identityId },
    });
    // Another company's client reads as not found
    if (!entry) throw new NotFoundException('العميل غير موجود');
    return entry;
  }

  async detailRow(identityId: string, id: string) {
    const [row] = await this.rows(identityId, { id });
    if (!row) throw new NotFoundException('العميل غير موجود');
    return row;
  }

  clientRequests(identityId: string, clientIdentityId: string) {
    return this.prisma.companyRequest.findMany({
      where: {
        clientIdentityId,
        OR: [
          { targetIdentityId: identityId },
          { acceptedByIdentityId: identityId },
        ],
      },
      select: CLIENT_REQUEST_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  /** A request of this client with this company, for a note to be about. */
  async assertClientRequest(
    identityId: string,
    clientIdentityId: string | null,
    requestId: string,
  ) {
    const request = clientIdentityId
      ? await this.prisma.companyRequest.findFirst({
          where: {
            id: requestId,
            clientIdentityId,
            OR: [
              { targetIdentityId: identityId },
              { acceptedByIdentityId: identityId },
            ],
          },
          select: { id: true },
        })
      : null;
    if (!request) throw new BadRequestException('الطلب غير صالح لهذا العميل');
  }
}
