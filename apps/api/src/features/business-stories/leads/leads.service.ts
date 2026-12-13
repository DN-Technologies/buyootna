import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LeadStatus, Prisma } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { blockedUserIdsFor } from '../../blocks/block.rules';
import { CompanyClientsService } from '../../company-clients/company-clients.service';
import {
  PERSONA_SELECT,
  personaName,
  personaPhoto,
} from '../../company-clients/company-clients.view';
import type { ManualLeadStatus } from './leads.dto';

type Actor = { userId: string; identityId: string };

export const LEADS_TEXT = {
  notFound: 'العميل المحتمل غير موجود',
};

const DEFAULT_LIMIT = 20;

const LEAD_SELECT = {
  id: true,
  status: true,
  propertyId: true,
  createdAt: true,
  updatedAt: true,
  customer: { select: PERSONA_SELECT },
  firstStory: { select: { id: true, publishedAt: true } },
} satisfies Prisma.LeadSelect;
type LeadRow = Prisma.LeadGetPayload<{ select: typeof LEAD_SELECT }>;

/** What happened on a lead, for its timeline. */
export type LeadActivityKind =
  'INTERESTED' | 'DETAILS_REQUESTED' | 'VIEWING_REQUESTED' | 'MANUAL' | 'OTHER';

/**
 * Business Stories C4 «العملاء المحتملون»: the business's own leads (one
 * per customer and listing, F-4), by stage, each with its history. Events
 * move a lead forward on their own (C1, C2, later B3); a person sets
 * QUALIFIED, CONVERTED or LOST, with a note. Only the business's own leads,
 * none with an account blocked either way; customers never see leads.
 */
@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clients: CompanyClientsService,
  ) {}

  private async scope(actor: Actor): Promise<Prisma.LeadWhereInput> {
    const blocked = await blockedUserIdsFor(this.prisma, actor.userId);
    return {
      businessIdentityId: actor.identityId,
      ...(blocked.length > 0
        ? { customer: { userId: { notIn: blocked } } }
        : {}),
    };
  }

  async list(
    actor: Actor,
    query: { status?: LeadStatus; cursor?: string; limit?: number },
  ) {
    const scope = await this.scope(actor);
    const take = query.limit ?? DEFAULT_LIMIT;
    const [rows, grouped] = await Promise.all([
      this.prisma.lead.findMany({
        where: { ...scope, ...(query.status ? { status: query.status } : {}) },
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        take: take + 1,
        ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
        select: LEAD_SELECT,
      }),
      this.prisma.lead.groupBy({
        by: ['status'],
        where: scope,
        _count: { _all: true },
      }),
    ]);
    const page = rows.slice(0, take);
    const views = await this.toViews(actor.identityId, page);
    const counts: Record<string, number> = { ALL: 0 };
    for (const g of grouped) {
      counts[g.status] = g._count._all;
      counts.ALL += g._count._all;
    }
    return {
      items: views,
      nextCursor: rows.length > take ? page[page.length - 1].id : null,
      counts,
    };
  }

  async detail(actor: Actor, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, ...(await this.scope(actor)) },
      select: {
        ...LEAD_SELECT,
        activities: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            from: true,
            to: true,
            byUserId: true,
            sourceEventId: true,
            note: true,
            createdAt: true,
          },
        },
      },
    });
    if (!lead) throw new NotFoundException(LEADS_TEXT.notFound);

    const eventIds = lead.activities.flatMap((a) =>
      a.sourceEventId ? [a.sourceEventId] : [],
    );
    const events = eventIds.length
      ? await this.prisma.storyEvent.findMany({
          where: { id: { in: eventIds } },
          select: { id: true, kind: true },
        })
      : [];
    const kindOf = new Map(events.map((e) => [e.id, e.kind]));
    const [view] = await this.toViews(actor.identityId, [lead]);
    return {
      ...view,
      activities: lead.activities.map((a) => ({
        id: a.id,
        from: a.from,
        to: a.to,
        kind: activityKind(
          a,
          a.sourceEventId ? kindOf.get(a.sourceEventId) : undefined,
        ),
        note: a.note,
        at: a.createdAt.toISOString(),
      })),
    };
  }

  /** A person moves the lead: qualified, won or lost (any stage, LOST too). */
  async setStatus(
    actor: Actor,
    id: string,
    dto: { status: ManualLeadStatus; note?: string },
  ) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, ...(await this.scope(actor)) },
      select: { id: true, status: true },
    });
    if (!lead) throw new NotFoundException(LEADS_TEXT.notFound);
    const note = dto.note?.trim() || null;
    if (lead.status !== dto.status || note) {
      await this.prisma.lead.update({
        where: { id },
        data: {
          status: dto.status,
          activities: {
            create: {
              from: lead.status,
              to: dto.status,
              byUserId: actor.userId,
              note,
            },
          },
        },
      });
    }
    return this.detail(actor, id);
  }

  /**
   * «إضافة للعملاء»: the lead's customer into the business's client book,
   * through the book's own add (its rules: a lead counts as dealt with,
   * blocked accounts refused). Repeat-safe: the existing entry when there.
   */
  async addToClients(actor: Actor, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, ...(await this.scope(actor)) },
      select: { customerIdentityId: true },
    });
    if (!lead) throw new NotFoundException(LEADS_TEXT.notFound);
    const existing = () =>
      this.prisma.companyClient.findFirst({
        where: {
          companyIdentityId: actor.identityId,
          clientIdentityId: lead.customerIdentityId,
        },
        select: { id: true },
      });
    const found = await existing();
    if (found) return { clientId: found.id };
    try {
      const row = await this.clients.add(actor.identityId, {
        identityId: lead.customerIdentityId,
      });
      return { clientId: row.id };
    } catch (e) {
      // Added in parallel: the same answer
      if (e instanceof ConflictException) {
        const entry = await existing();
        if (entry) return { clientId: entry.id };
      }
      throw e;
    }
  }

  private async toViews(businessId: string, rows: LeadRow[]) {
    if (rows.length === 0) return [];
    const propertyIds = [
      ...new Set(rows.flatMap((r) => (r.propertyId ? [r.propertyId] : []))),
    ];
    const customerIds = [...new Set(rows.map((r) => r.customer.id))];
    const [properties, clients] = await Promise.all([
      this.prisma.property.findMany({
        where: { id: { in: propertyIds } },
        select: {
          id: true,
          type: true,
          category: true,
          location: true,
          images: true,
          status: true,
        },
      }),
      this.prisma.companyClient.findMany({
        where: {
          companyIdentityId: businessId,
          clientIdentityId: { in: customerIds },
        },
        select: { id: true, clientIdentityId: true },
      }),
    ]);
    const propertyOf = new Map(properties.map((p) => [p.id, p]));
    const clientOf = new Map(clients.map((c) => [c.clientIdentityId, c.id]));
    return rows.map((r) => {
      const p = r.propertyId ? propertyOf.get(r.propertyId) : undefined;
      return {
        id: r.id,
        status: r.status,
        customer: {
          identityId: r.customer.id,
          name: personaName(r.customer),
          avatarUrl: personaPhoto(r.customer),
        },
        // A deleted listing: the lead stays, about no listing shown
        property: p
          ? {
              id: p.id,
              type: p.type,
              category: p.category,
              location: p.location,
              coverUrl: p.images[0] ?? null,
              active: p.status === 'ACTIVE',
            }
          : null,
        firstStory: r.firstStory
          ? {
              id: r.firstStory.id,
              publishedAt: r.firstStory.publishedAt?.toISOString() ?? null,
            }
          : null,
        clientId: clientOf.get(r.customer.id) ?? null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      };
    });
  }
}

function activityKind(
  a: { byUserId: string | null },
  eventKind: string | undefined,
): LeadActivityKind {
  if (a.byUserId) return 'MANUAL';
  if (
    eventKind === 'INTERESTED' ||
    eventKind === 'DETAILS_REQUESTED' ||
    eventKind === 'VIEWING_REQUESTED'
  ) {
    return eventKind;
  }
  return 'OTHER';
}
