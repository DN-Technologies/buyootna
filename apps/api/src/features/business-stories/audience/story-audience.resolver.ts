import { BadRequestException } from '@nestjs/common';
import type { Prisma, PrismaClient } from '@prisma/client';

import { matchingClients } from '../matching/matching-clients';
import { segmentClientIds } from '../segments/segment-clients';
import { storedRules } from '../segments/segment-rules';
import type { StoryAudienceDto } from './story-audience.dto';

type Db = PrismaClient | Prisma.TransactionClient;

export interface AudienceMember {
  viewerIdentityId: string;
  // "all", "client", "match", "list:<listId>" or "segment:<segmentId>"
  reason: string;
}

export interface ResolvedAudience {
  audience: 'ALL_CLIENTS' | 'SELECTED';
  // What the author chose, stored on the story
  spec: {
    mode: string;
    clientIds: string[];
    listIds: string[];
    // A2: only when segments were chosen
    segmentIds?: string[];
    // D2: only when matches were picked
    match?: { propertyId: string; clientIds: string[] };
    // A4: only when something was left out
    exclude?: { clientIds: string[]; listIds: string[] };
  };
  members: AudienceMember[];
  // A4: people the choice brought in that an exclusion took out
  excludedCount: number;
}

export const AUDIENCE_TEXT = {
  empty: 'لا يوجد عملاء في هذا الجمهور',
  nothingChosen: 'اختر عملاء أو قوائم',
  clientNotFound: 'عميل غير موجود',
  listNotFound: 'قائمة غير موجودة',
  segmentNotFound: 'شريحة غير موجودة',
  listingNotFound: 'إعلان غير موجود',
  otherListing: 'العملاء المطابقون لإعلان آخر غير إعلان القصة',
};

const unique = (ids: string[] | undefined) => [...new Set(ids ?? [])];

/** One person in the audience, and the book entry that brought them in. */
export interface ComputedMember extends AudienceMember {
  clientId: string;
}

/** The audience before the empty check: what preview shows, publish uses. */
export interface ComputedAudience {
  audience: 'ALL_CLIENTS' | 'SELECTED';
  spec: ResolvedAudience['spec'];
  members: ComputedMember[];
  // A4: the book entries whose people an exclusion took out
  excludedClientIds: string[];
  // Chosen clients outside the app (no persona): they can't see stories
  externalClientIds: string[];
}

/**
 * Turns the author's choice into the people who will see the story
 * (docs/business-stories/architecture.md §4). Only the business's own
 * client book and lists are accepted (another business's id is 400), for
 * what's included and what's excluded alike. Members are the book's app
 * personas whose account is active, isn't the author's own account, and
 * has no block either way with it; clients outside the app can't see
 * stories and are only reported. Exclusions (A4) are taken out last, so
 * they always win. Read only. The preview (A5) shows exactly this; publish
 * goes through resolveStoryAudience, which also refuses an empty one.
 */
export async function computeStoryAudience(
  db: Db,
  businessIdentityId: string,
  choice: StoryAudienceDto,
): Promise<ComputedAudience | null> {
  if (choice.mode === 'EVERYONE') return null;
  const clientIds = unique(choice.clientIds);
  const listIds = unique(choice.listIds);
  const segmentIds = unique(choice.segmentIds);
  const excludeClientIds = unique(choice.exclude?.clientIds);
  const excludeListIds = unique(choice.exclude?.listIds);
  const selected = choice.mode === 'SELECTED';
  const match =
    selected && choice.match
      ? {
          propertyId: choice.match.propertyId,
          clientIds: unique(choice.match.clientIds),
        }
      : null;
  const excluding = excludeClientIds.length > 0 || excludeListIds.length > 0;

  if (
    selected &&
    clientIds.length === 0 &&
    listIds.length === 0 &&
    segmentIds.length === 0 &&
    !match
  ) {
    throw new BadRequestException(AUDIENCE_TEXT.nothingChosen);
  }
  await assertOwned(
    db,
    businessIdentityId,
    unique([...clientIds, ...excludeClientIds, ...(match?.clientIds ?? [])]),
    unique([...listIds, ...excludeListIds]),
  );
  // A2: who each chosen segment takes in now (a snapshot, like lists)
  const segmentOf = new Map<string, string>();
  if (selected && segmentIds.length) {
    const segments = await db.audienceSegment.findMany({
      where: { id: { in: segmentIds }, businessIdentityId },
      select: { id: true, rules: true },
    });
    if (segments.length !== segmentIds.length) {
      throw new BadRequestException(AUDIENCE_TEXT.segmentNotFound);
    }
    const ordered = segmentIds.map((id) => segments.find((s) => s.id === id)!);
    const matched = await segmentClientIds(
      db,
      businessIdentityId,
      ordered.map((s) => storedRules(s.rules) ?? { op: 'ALL', conditions: [] }),
    );
    ordered.forEach((s, i) => {
      for (const clientId of matched[i]) {
        if (!segmentOf.has(clientId)) segmentOf.set(clientId, s.id);
      }
    });
  }
  const segmentClients = [...segmentOf.keys()];

  // D2: the picked matches the listing still suits; one who stopped
  // sharing since isn't among them
  let matchClients: string[] = [];
  if (match) {
    const found = await matchingClients(
      db,
      businessIdentityId,
      match.propertyId,
      match.clientIds,
    );
    if (!found) throw new BadRequestException(AUDIENCE_TEXT.listingNotFound);
    matchClients = found.map((m) => m.clientId);
  }

  // Who the choice covers in the book, before who can see stories
  const chosenWhere: Prisma.CompanyClientWhereInput = selected
    ? {
        OR: [
          ...(clientIds.length ? [{ id: { in: clientIds } }] : []),
          ...(listIds.length
            ? [{ listMemberships: { some: { listId: { in: listIds } } } }]
            : []),
          ...(segmentClients.length ? [{ id: { in: segmentClients } }] : []),
          ...(matchClients.length ? [{ id: { in: matchClients } }] : []),
        ],
      }
    : {};
  const excludedWhere: Prisma.CompanyClientWhereInput = {
    OR: [
      ...(excludeClientIds.length ? [{ id: { in: excludeClientIds } }] : []),
      ...(excludeListIds.length
        ? [{ listMemberships: { some: { listId: { in: excludeListIds } } } }]
        : []),
    ],
  };

  const author = await db.identity.findUniqueOrThrow({
    where: { id: businessIdentityId },
    select: { userId: true },
  });
  const [rows, external] = await Promise.all([
    db.companyClient.findMany({
      where: {
        companyIdentityId: businessIdentityId,
        clientIdentity: {
          user: {
            id: { not: author.userId },
            isDisabled: false,
            isBlocked: false,
            blocksMade: { none: { blockedUserId: author.userId } },
            blocksReceived: { none: { blockerUserId: author.userId } },
          },
        },
        ...chosenWhere,
      },
      select: {
        id: true,
        clientIdentityId: true,
        listMemberships: listIds.length
          ? {
              where: { listId: { in: listIds } },
              select: { listId: true },
              orderBy: { addedAt: 'asc' },
              take: 1,
            }
          : false,
      },
      orderBy: { createdAt: 'asc' },
    }),
    db.companyClient.findMany({
      where: {
        companyIdentityId: businessIdentityId,
        clientIdentityId: null,
        AND: [chosenWhere, ...(excluding ? [{ NOT: excludedWhere }] : [])],
      },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const chosen = new Set(clientIds);
  const matched = new Set(matchClients);
  const members = new Map<string, ComputedMember>();
  for (const row of rows) {
    if (!row.clientIdentityId || members.has(row.clientIdentityId)) continue;
    const list = row.listMemberships?.[0]?.listId;
    members.set(row.clientIdentityId, {
      viewerIdentityId: row.clientIdentityId,
      clientId: row.id,
      reason: !selected
        ? 'all'
        : chosen.has(row.id)
          ? 'client'
          : matched.has(row.id)
            ? 'match'
            : list
              ? `list:${list}`
              : `segment:${segmentOf.get(row.id)}`,
    });
  }

  // A4: last, so an exclusion always wins (a client both chosen and
  // excluded, or in an included and an excluded list, is left out). By
  // person: the same persona twice in the book goes as one
  const excludedClientIds: string[] = [];
  if (excluding) {
    const out = await db.companyClient.findMany({
      where: {
        companyIdentityId: businessIdentityId,
        clientIdentityId: { not: null },
        ...excludedWhere,
      },
      select: { clientIdentityId: true },
    });
    for (const row of out) {
      const member = row.clientIdentityId
        ? members.get(row.clientIdentityId)
        : undefined;
      if (member) {
        members.delete(member.viewerIdentityId);
        excludedClientIds.push(member.clientId);
      }
    }
  }

  return {
    audience: selected ? 'SELECTED' : 'ALL_CLIENTS',
    spec: {
      mode: choice.mode,
      clientIds,
      listIds,
      ...(segmentIds.length ? { segmentIds } : {}),
      ...(match ? { match } : {}),
      ...(excluding
        ? { exclude: { clientIds: excludeClientIds, listIds: excludeListIds } }
        : {}),
    },
    members: [...members.values()],
    excludedClientIds,
    externalClientIds: external.map((e) => e.id),
  };
}

/**
 * For publish: the audience to write, refused when nobody is in it
 * («لا يوجد عملاء في هذا الجمهور»).
 */
export async function resolveStoryAudience(
  db: Db,
  businessIdentityId: string,
  choice: StoryAudienceDto,
): Promise<ResolvedAudience | null> {
  const computed = await computeStoryAudience(db, businessIdentityId, choice);
  if (!computed) return null;
  if (computed.members.length === 0) {
    throw new BadRequestException(AUDIENCE_TEXT.empty);
  }
  return {
    audience: computed.audience,
    spec: computed.spec,
    members: computed.members.map(({ viewerIdentityId, reason }) => ({
      viewerIdentityId,
      reason,
    })),
    excludedCount: computed.excludedClientIds.length,
  };
}

/** D2: matches are for the story's own listing, not one linked before. */
export function assertMatchForListing(
  choice: StoryAudienceDto | undefined,
  propertyId: string | undefined,
): void {
  if (
    choice?.mode === 'SELECTED' &&
    choice.match &&
    choice.match.propertyId !== propertyId
  ) {
    throw new BadRequestException(AUDIENCE_TEXT.otherListing);
  }
}

/** Another business's client or list is refused (400), never used. */
async function assertOwned(
  db: Db,
  businessIdentityId: string,
  clientIds: string[],
  listIds: string[],
): Promise<void> {
  const [clients, lists] = await Promise.all([
    clientIds.length
      ? db.companyClient.count({
          where: {
            id: { in: clientIds },
            companyIdentityId: businessIdentityId,
          },
        })
      : 0,
    listIds.length
      ? db.clientList.count({
          where: { id: { in: listIds }, businessIdentityId },
        })
      : 0,
  ]);
  if (clients !== clientIds.length) {
    throw new BadRequestException(AUDIENCE_TEXT.clientNotFound);
  }
  if (lists !== listIds.length) {
    throw new BadRequestException(AUDIENCE_TEXT.listNotFound);
  }
}
