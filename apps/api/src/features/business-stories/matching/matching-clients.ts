import type { Prisma, PrismaClient } from '@prisma/client';

import { sharedSearches } from '../preferences/shared-searches';
import { bestMatch, compareMatches, type SourceMatch } from './match-rules';

type Db = PrismaClient | Prisma.TransactionClient;

export interface ClientMatch extends SourceMatch {
  clientId: string;
}

const LISTING_SELECT = {
  status: true,
  type: true,
  category: true,
  governorateId: true,
  areaId: true,
  price: true,
  areaSize: true,
  beds: true,
  baths: true,
  floors: true,
  requestYear: true,
  requiredYear: true,
  startDate: true,
} satisfies Prisma.PropertySelect;

/**
 * The clients of the business's book one of its listings suits now, best
 * first; equal scores by latest action on its stories, then newest in the
 * book. Null when the listing isn't the business's. A closed or expired
 * one suits nobody. `clientIds` looks at those entries only. Clients with
 * no preferences aren't here; who a story can't reach still is (that's
 * computeStoryAudience's part).
 */
export async function matchingClients(
  db: Db,
  businessId: string,
  propertyId: string,
  clientIds?: string[],
): Promise<ClientMatch[] | null> {
  const listing = await db.property.findFirst({
    where: { id: propertyId, identityId: businessId },
    select: LISTING_SELECT,
  });
  if (!listing) return null;
  if (listing.status !== 'ACTIVE') return [];

  const [rows, searches, events] = await Promise.all([
    db.companyClient.findMany({
      where: {
        companyIdentityId: businessId,
        ...(clientIds ? { id: { in: clientIds } } : {}),
      },
      select: {
        id: true,
        clientIdentityId: true,
        createdAt: true,
        preference: true,
      },
    }),
    sharedSearches(db, businessId),
    db.storyEvent.groupBy({
      by: ['actorIdentityId'],
      where: { businessIdentityId: businessId },
      _max: { createdAt: true },
    }),
  ]);
  const lastEventOf = new Map(
    events.map((e) => [e.actorIdentityId, e._max.createdAt?.getTime() ?? 0]),
  );

  return rows
    .flatMap((r) => {
      const persona = r.clientIdentityId;
      const match = bestMatch(
        listing,
        r.preference,
        (persona && searches.get(persona)) || [],
      );
      if (!match) return [];
      const lastEventAt = (persona && lastEventOf.get(persona)) || 0;
      return [{ ...match, clientId: r.id, lastEventAt, addedAt: r.createdAt }];
    })
    .sort(
      (a, b) =>
        compareMatches(a, b) ||
        b.lastEventAt - a.lastEventAt ||
        b.addedAt.getTime() - a.addedAt.getTime(),
    )
    .map(({ clientId, source, criteria, matched, stated }) => ({
      clientId,
      source,
      criteria,
      matched,
      stated,
    }));
}
