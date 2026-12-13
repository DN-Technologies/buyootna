import { Prisma } from '@prisma/client';
import type { PrismaService } from '../../../../core/prisma/prisma.service';

// What an admin's delete logs when no reason was typed
export const ADMIN_DELETE_DEFAULT_REASON =
  'تم حذف الإعلان بواسطة الإدارة بسبب بلاغ';

export interface DeletedAdInfo {
  deletedAt: string;
  reason: string | null;
  deletedBy: { id: string; name: string } | null;
}

/**
 * D34: the ads an admin deleted from these personas, newest first, as the
 * ad was (its snapshot) with status DELETED and who deleted it, when and
 * why. An owner's own deletes keep no snapshot and are not listed.
 */
export async function findDeletedAds(
  prisma: PrismaService,
  identityIds: string[],
): Promise<Map<string, Record<string, unknown>[]>> {
  const byIdentity = new Map<string, Record<string, unknown>[]>();
  if (identityIds.length === 0) return byIdentity;

  const logs = await prisma.propertyDeletionLog.findMany({
    where: {
      identityId: { in: identityIds },
      snapshot: { not: Prisma.DbNull },
    },
    orderBy: { createdAt: 'desc' },
  });
  const withSnapshot = logs.filter(
    (l) => l.snapshot && typeof l.snapshot === 'object',
  );
  if (withSnapshot.length === 0) return byIdentity;

  const adminIds = [
    ...new Set(
      withSnapshot
        .map((l) => l.deletedByAdminId)
        .filter((id): id is string => !!id),
    ),
  ];
  const admins = adminIds.length
    ? await prisma.user.findMany({
        where: { id: { in: adminIds } },
        select: { id: true, name: true, email: true },
      })
    : [];
  const adminName = new Map(
    admins.map((a) => [a.id, a.name || a.email || 'مشرف']),
  );

  for (const log of withSnapshot) {
    const deletion: DeletedAdInfo = {
      deletedAt: log.createdAt.toISOString(),
      reason: log.reason === ADMIN_DELETE_DEFAULT_REASON ? null : log.reason,
      deletedBy: log.deletedByAdminId
        ? {
            id: log.deletedByAdminId,
            name: adminName.get(log.deletedByAdminId) ?? 'مشرف',
          }
        : null,
    };
    const ad = {
      ...(log.snapshot as Record<string, unknown>),
      status: 'DELETED',
      isHidden: false,
      isFeatured: false,
      deletion,
    };
    const key = log.identityId as string;
    byIdentity.set(key, [...(byIdentity.get(key) ?? []), ad]);
  }
  return byIdentity;
}
