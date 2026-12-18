import {
  type LeadStatus,
  type Prisma,
  type PrismaClient,
  PropertyCategory,
} from '@prisma/client';

import {
  clientMatches,
  liveConditions,
  type PreferenceSource,
  type SegmentClient,
} from './segment-matcher';
import type { SegmentRules } from './segment-rules';

type Db = PrismaClient | Prisma.TransactionClient;

// Alert category ids are the lowercase PropertyCategory values
function alertCategory(id: string | null): PropertyCategory[] {
  const upper = id?.toUpperCase();
  return upper && upper in PropertyCategory ? [upper as PropertyCategory] : [];
}

/**
 * The business's whole book as segments see it: each client's recorded
 * preferences, the live property searches they share with it (D1, only
 * while the share is on), their lists, lead stages and latest story
 * action. Only its own rows are read; a book is at most MAX_CLIENTS.
 */
export async function loadSegmentClients(
  db: Db,
  businessId: string,
): Promise<{ clients: SegmentClient[]; listIds: Set<string> }> {
  const [rows, lists, shares, leads, events] = await Promise.all([
    db.companyClient.findMany({
      where: { companyIdentityId: businessId },
      select: {
        id: true,
        status: true,
        clientIdentityId: true,
        preference: true,
        listMemberships: { select: { listId: true } },
      },
    }),
    db.clientList.findMany({
      where: { businessIdentityId: businessId },
      select: { id: true },
    }),
    db.preferenceShare.findMany({
      where: { businessIdentityId: businessId, revokedAt: null },
      select: { customerIdentityId: true },
    }),
    db.lead.findMany({
      where: { businessIdentityId: businessId },
      select: { customerIdentityId: true, status: true },
    }),
    db.storyEvent.groupBy({
      by: ['actorIdentityId'],
      where: { businessIdentityId: businessId },
      _max: { createdAt: true },
    }),
  ]);

  const sharing = shares.map((s) => s.customerIdentityId);
  const alerts = sharing.length
    ? await db.alert.findMany({
        where: {
          identityId: { in: sharing },
          type: 'PROPERTIES',
          isActive: true,
        },
        select: {
          identityId: true,
          operationType: true,
          categoryId: true,
          governorateId: true,
          price: true,
          rentValue: true,
          rooms: true,
        },
      })
    : [];

  const sharedOf = new Map<string, PreferenceSource[]>();
  for (const a of alerts) {
    const list = sharedOf.get(a.identityId) ?? [];
    // A saved search's price is the most they'd pay
    list.push({
      intent: a.operationType,
      categories: alertCategory(a.categoryId),
      governorateIds: [a.governorateId],
      budgetMin: null,
      budgetMax: a.rentValue || a.price || null,
      rooms: a.rooms || null,
    });
    sharedOf.set(a.identityId, list);
  }
  const leadsOf = new Map<string, Set<LeadStatus>>();
  for (const l of leads) {
    const set = leadsOf.get(l.customerIdentityId) ?? new Set<LeadStatus>();
    set.add(l.status);
    leadsOf.set(l.customerIdentityId, set);
  }
  const lastEventOf = new Map(
    events.map((e) => [e.actorIdentityId, e._max.createdAt]),
  );

  const clients = rows.map((r): SegmentClient => {
    const persona = r.clientIdentityId;
    const p = r.preference;
    const recorded: PreferenceSource[] = p
      ? [
          {
            intent: p.intent,
            categories: p.categories,
            governorateIds: p.governorateIds,
            budgetMin: p.budgetMin,
            budgetMax: p.budgetMax,
            rooms: p.bedsMin,
          },
        ]
      : [];
    return {
      clientId: r.id,
      status: r.status,
      listIds: new Set(r.listMemberships.map((m) => m.listId)),
      sources: [...recorded, ...((persona && sharedOf.get(persona)) || [])],
      leadStatuses: (persona && leadsOf.get(persona)) || new Set(),
      lastEventAt: (persona && lastEventOf.get(persona)) || null,
    };
  });
  return { clients, listIds: new Set(lists.map((l) => l.id)) };
}

/** The book entries each set of rules takes in now, in order. */
export async function segmentClientIds(
  db: Db,
  businessId: string,
  rulesList: SegmentRules[],
  now = new Date(),
): Promise<string[][]> {
  if (rulesList.length === 0) return [];
  const { clients, listIds } = await loadSegmentClients(db, businessId);
  return rulesList.map((rules) => {
    const conditions = liveConditions(rules, listIds);
    return clients
      .filter((c) => clientMatches(rules.op, conditions, c, now))
      .map((c) => c.clientId);
  });
}
