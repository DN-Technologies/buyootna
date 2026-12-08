import { BadRequestException } from '@nestjs/common';
import type { Prisma, PrismaClient } from '@prisma/client';

import type { StoryAudienceDto } from './story-audience.dto';

type Db = PrismaClient | Prisma.TransactionClient;

export interface AudienceMember {
  viewerIdentityId: string;
  // "all", "client" or "list:<listId>"
  reason: string;
}

export interface ResolvedAudience {
  audience: 'ALL_CLIENTS' | 'SELECTED';
  // What the author chose, stored on the story
  spec: {
    mode: string;
    clientIds: string[];
    listIds: string[];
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
};

const unique = (ids: string[] | undefined) => [...new Set(ids ?? [])];

/**
 * Turns the author's choice into the people who will see the story
 * (docs/business-stories/architecture.md §4). Only the business's own
 * client book and lists are accepted (another business's id is 400), for
 * what's included and what's excluded alike. Members are the book's app
 * personas whose account is active, isn't the author's own account, and
 * has no block either way with it; clients outside the app can't see
 * stories and are left out. Exclusions (A4) are taken out last, so they
 * always win. An audience with nobody in it is refused. Read only: publish
 * writes the rows.
 */
export async function resolveStoryAudience(
  db: Db,
  businessIdentityId: string,
  choice: StoryAudienceDto,
): Promise<ResolvedAudience | null> {
  if (choice.mode === 'EVERYONE') return null;
  const clientIds = unique(choice.clientIds);
  const listIds = unique(choice.listIds);
  const excludeClientIds = unique(choice.exclude?.clientIds);
  const excludeListIds = unique(choice.exclude?.listIds);
  const selected = choice.mode === 'SELECTED';
  const excluding = excludeClientIds.length > 0 || excludeListIds.length > 0;

  if (selected && clientIds.length === 0 && listIds.length === 0) {
    throw new BadRequestException(AUDIENCE_TEXT.nothingChosen);
  }
  await assertOwned(
    db,
    businessIdentityId,
    unique([...clientIds, ...excludeClientIds]),
    unique([...listIds, ...excludeListIds]),
  );

  const author = await db.identity.findUniqueOrThrow({
    where: { id: businessIdentityId },
    select: { userId: true },
  });
  const rows = await db.companyClient.findMany({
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
      ...(selected
        ? {
            OR: [
              ...(clientIds.length ? [{ id: { in: clientIds } }] : []),
              ...(listIds.length
                ? [{ listMemberships: { some: { listId: { in: listIds } } } }]
                : []),
            ],
          }
        : {}),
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
  });

  const chosen = new Set(clientIds);
  const members = new Map<string, AudienceMember>();
  for (const row of rows) {
    if (!row.clientIdentityId || members.has(row.clientIdentityId)) continue;
    const list = row.listMemberships?.[0]?.listId;
    members.set(row.clientIdentityId, {
      viewerIdentityId: row.clientIdentityId,
      reason: !selected
        ? 'all'
        : chosen.has(row.id)
          ? 'client'
          : `list:${list}`,
    });
  }

  // A4: last, so an exclusion always wins (a client both chosen and
  // excluded, or in an included and an excluded list, is left out). By
  // person: the same persona twice in the book goes as one
  let excludedCount = 0;
  if (excluding) {
    const out = await db.companyClient.findMany({
      where: {
        companyIdentityId: businessIdentityId,
        clientIdentityId: { not: null },
        OR: [
          ...(excludeClientIds.length
            ? [{ id: { in: excludeClientIds } }]
            : []),
          ...(excludeListIds.length
            ? [
                {
                  listMemberships: {
                    some: { listId: { in: excludeListIds } },
                  },
                },
              ]
            : []),
        ],
      },
      select: { clientIdentityId: true },
    });
    for (const row of out) {
      if (row.clientIdentityId && members.delete(row.clientIdentityId)) {
        excludedCount += 1;
      }
    }
  }
  if (members.size === 0) throw new BadRequestException(AUDIENCE_TEXT.empty);

  return {
    audience: selected ? 'SELECTED' : 'ALL_CLIENTS',
    spec: {
      mode: choice.mode,
      clientIds,
      listIds,
      ...(excluding
        ? { exclude: { clientIds: excludeClientIds, listIds: excludeListIds } }
        : {}),
    },
    members: [...members.values()],
    excludedCount,
  };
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
