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
  spec: { mode: string; clientIds: string[]; listIds: string[] };
  members: AudienceMember[];
}

export const AUDIENCE_TEXT = {
  empty: 'لا يوجد عملاء في هذا الجمهور',
  nothingChosen: 'اختر عملاء أو قوائم',
  clientNotFound: 'عميل غير موجود',
  listNotFound: 'قائمة غير موجودة',
};

/**
 * Turns the author's choice into the people who will see the story
 * (docs/business-stories/architecture.md §4). Only the business's own
 * client book and lists are accepted (another business's id is 400).
 * Members are the book's app personas whose account is active, isn't the
 * author's own account, and has no block either way with it; clients
 * outside the app can't see stories and are left out. An audience with
 * nobody in it is refused. Read only: publish writes the rows.
 */
export async function resolveStoryAudience(
  db: Db,
  businessIdentityId: string,
  choice: StoryAudienceDto,
): Promise<ResolvedAudience | null> {
  if (choice.mode === 'EVERYONE') return null;
  const clientIds = [...new Set(choice.clientIds ?? [])];
  const listIds = [...new Set(choice.listIds ?? [])];
  const selected = choice.mode === 'SELECTED';

  if (selected) {
    if (clientIds.length === 0 && listIds.length === 0) {
      throw new BadRequestException(AUDIENCE_TEXT.nothingChosen);
    }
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
  if (members.size === 0) throw new BadRequestException(AUDIENCE_TEXT.empty);

  return {
    audience: selected ? 'SELECTED' : 'ALL_CLIENTS',
    spec: { mode: choice.mode, clientIds, listIds },
    members: [...members.values()],
  };
}
