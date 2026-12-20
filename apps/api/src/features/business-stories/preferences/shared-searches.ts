import type { Prisma, PrismaClient } from '@prisma/client';

type Db = PrismaClient | Prisma.TransactionClient;

/** The criteria of a shared search, all that matching and segments read. */
const SEARCH_SELECT = {
  identityId: true,
  type: true,
  operationType: true,
  governorateId: true,
  areaId: true,
  categoryId: true,
  price: true,
  rentValue: true,
  areaSize: true,
  rooms: true,
  baths: true,
  floors: true,
  requestYear: true,
  requiredYear: true,
  startDate: true,
  endDate: true,
} satisfies Prisma.AlertSelect;

export type SharedSearch = Prisma.AlertGetPayload<{
  select: typeof SEARCH_SELECT;
}>;

/**
 * The live property searches customers share with this business (D1), by
 * customer. The one place segments (A2) and matching (D2) read alerts: only
 * while the share is on, so stopping it ends both at once. Who is blocked
 * is left out later, with everyone a story can't reach
 * (computeStoryAudience).
 */
export async function sharedSearches(
  db: Db,
  businessId: string,
): Promise<Map<string, SharedSearch[]>> {
  const of = new Map<string, SharedSearch[]>();
  const shares = await db.preferenceShare.findMany({
    where: { businessIdentityId: businessId, revokedAt: null },
    select: { customerIdentityId: true },
  });
  if (shares.length === 0) return of;
  const alerts = await db.alert.findMany({
    where: {
      identityId: { in: shares.map((s) => s.customerIdentityId) },
      type: 'PROPERTIES',
      isActive: true,
    },
    select: SEARCH_SELECT,
  });
  for (const a of alerts) {
    of.set(a.identityId, [...(of.get(a.identityId) ?? []), a]);
  }
  return of;
}
