import type { Prisma, PrismaClient } from '@prisma/client';

import type { MatchableProperty } from '../../alerts/alert-matching.util';
import {
  type SharedSearch,
  sharedSearches,
} from '../preferences/shared-searches';
import { bestMatch, compareMatches, type SourceMatch } from './match-rules';

type Db = PrismaClient | Prisma.TransactionClient;

export interface ClientMatch extends SourceMatch {
  clientId: string;
}

/** What matching reads of a listing, and whether it's live. */
export const MATCH_LISTING_SELECT = {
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

const ENTRY_SELECT = {
  id: true,
  clientIdentityId: true,
  createdAt: true,
  preference: true,
} satisfies Prisma.CompanyClientSelect;
type MatchEntry = Prisma.CompanyClientGetPayload<{
  select: typeof ENTRY_SELECT;
}>;

/** What the business may match with: its notes and the shares on now. */
export interface MatchBook {
  entries: MatchEntry[];
  // By customer persona
  searches: Map<string, SharedSearch[]>;
}

/** `clientIds` reads those entries of the business's book only. */
export async function loadMatchBook(
  db: Db,
  businessId: string,
  clientIds?: string[],
): Promise<MatchBook> {
  const [entries, searches] = await Promise.all([
    db.companyClient.findMany({
      where: {
        companyIdentityId: businessId,
        ...(clientIds ? { id: { in: clientIds } } : {}),
      },
      select: ENTRY_SELECT,
    }),
    sharedSearches(db, businessId),
  ]);
  return { entries, searches };
}

/** The book's entries a live listing suits, unordered, each with why. */
export function matchBook(
  listing: MatchableProperty,
  { entries, searches }: MatchBook,
): { entry: MatchEntry; match: SourceMatch }[] {
  return entries.flatMap((entry) => {
    const persona = entry.clientIdentityId;
    const match = bestMatch(
      listing,
      entry.preference,
      (persona && searches.get(persona)) || [],
    );
    return match ? [{ entry, match }] : [];
  });
}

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
    select: MATCH_LISTING_SELECT,
  });
  if (!listing) return null;
  if (listing.status !== 'ACTIVE') return [];

  const [book, events] = await Promise.all([
    loadMatchBook(db, businessId, clientIds),
    db.storyEvent.groupBy({
      by: ['actorIdentityId'],
      where: { businessIdentityId: businessId },
      _max: { createdAt: true },
    }),
  ]);
  const lastEventOf = new Map(
    events.map((e) => [e.actorIdentityId, e._max.createdAt?.getTime() ?? 0]),
  );

  return matchBook(listing, book)
    .map(({ entry, match }) => ({
      ...match,
      clientId: entry.id,
      lastEventAt:
        (entry.clientIdentityId && lastEventOf.get(entry.clientIdentityId)) ||
        0,
      addedAt: entry.createdAt,
    }))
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
