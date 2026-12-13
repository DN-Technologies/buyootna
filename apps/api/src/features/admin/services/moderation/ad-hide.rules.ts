import type { PrismaService } from '../../../../core/prisma/prisma.service';

export interface AdHideInfo {
  hiddenAt: string;
  reason: string | null;
  hiddenBy: { id: string; name: string } | null;
}

/**
 * Who hid these ads, when and why (Figma 5634:111577): the latest admin
 * PROPERTY_HIDDEN entry of each, with the reason typed in the hide dialog
 * (D33). An ad its owner hid has no entry and gets nothing.
 */
export async function findAdminHides(
  prisma: PrismaService,
  propertyIds: string[],
): Promise<Map<string, AdHideInfo>> {
  const byAd = new Map<string, AdHideInfo>();
  if (propertyIds.length === 0) return byAd;

  const logs = await prisma.adminActionLog.findMany({
    where: {
      action: 'PROPERTY_HIDDEN',
      targetType: 'PROPERTY',
      targetId: { in: propertyIds },
    },
    orderBy: { createdAt: 'desc' },
    include: { actorAdmin: { select: { id: true, name: true, email: true } } },
  });

  for (const log of logs) {
    if (!log.targetId || byAd.has(log.targetId)) continue;
    const meta = log.metadata as { reason?: unknown } | null;
    const reason =
      typeof meta?.reason === 'string' && meta.reason.trim()
        ? meta.reason
        : null;
    byAd.set(log.targetId, {
      hiddenAt: log.createdAt.toISOString(),
      reason,
      hiddenBy: log.actorAdmin
        ? {
            id: log.actorAdmin.id,
            name: log.actorAdmin.name || log.actorAdmin.email || 'مشرف',
          }
        : null,
    });
  }
  return byAd;
}
