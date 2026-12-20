import type { PrismaClient } from '@prisma/client';

import { isReservedName } from './reserved-names';

/** One profile (or account) whose name is already reserved. */
export interface ReservedNameMatch {
  /** Where the name is stored. */
  table:
    | 'User'
    | 'IndividualIdentityData'
    | 'CompanyIdentityData'
    | 'OfficeIdentityData'
    | 'ProviderIdentityData';
  /** The identity (persona), or the user for the account's own name. */
  id: string;
  userId: string | null;
  name: string;
}

type NameRow = { id: string; name: string | null; userId: string | null };

const PAGE = 2000;

/** Every row of one table, a page at a time, by row id. */
async function scan<T extends { id: string }>(
  load: (page: {
    take: number;
    orderBy: { id: 'asc' };
    skip?: number;
    cursor?: { id: string };
  }) => Promise<T[]>,
): Promise<T[]> {
  const rows: T[] = [];
  let cursor: string | undefined;
  for (;;) {
    const page = await load({
      take: PAGE,
      orderBy: { id: 'asc' },
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
    rows.push(...page);
    if (page.length < PAGE) return rows;
    cursor = page[page.length - 1].id;
  }
}

// A profile's name, its identity and the account it belongs to
const PROFILE = {
  id: true,
  identityId: true,
  name: true,
  identity: { select: { userId: true } },
} as const;

type ProfileRow = {
  id: string;
  identityId: string;
  name: string | null;
  identity: { userId: string } | null;
};

const asNameRow = (r: ProfileRow): NameRow => ({
  // The report shows the identity (persona), as the admin portal does
  id: r.identityId,
  name: r.name,
  userId: r.identity?.userId ?? null,
});

/**
 * Lists the accounts and profiles already named as Buyootna (the same rule
 * sign-up and edit profile now refuse). Reads only: nobody is renamed, the
 * owner reviews the list. Deleted rows are gone already; suspended
 * accounts are listed like any other.
 */
export async function findReservedNames(
  prisma: PrismaClient,
): Promise<ReservedNameMatch[]> {
  const [users, individuals, companies, offices, providers] = await Promise.all(
    [
      scan((page) =>
        prisma.user.findMany({ ...page, select: { id: true, name: true } }),
      ),
      scan((page) =>
        prisma.individualIdentityData.findMany({ ...page, select: PROFILE }),
      ),
      scan((page) =>
        prisma.companyIdentityData.findMany({ ...page, select: PROFILE }),
      ),
      scan((page) =>
        prisma.officeIdentityData.findMany({ ...page, select: PROFILE }),
      ),
      scan((page) =>
        prisma.providerIdentityData.findMany({ ...page, select: PROFILE }),
      ),
    ],
  );

  const tables: [ReservedNameMatch['table'], NameRow[]][] = [
    ['User', users.map((u) => ({ ...u, userId: u.id }))],
    ['IndividualIdentityData', individuals.map(asNameRow)],
    ['CompanyIdentityData', companies.map(asNameRow)],
    ['OfficeIdentityData', offices.map(asNameRow)],
    ['ProviderIdentityData', providers.map(asNameRow)],
  ];
  return tables.flatMap(([table, rows]) =>
    rows
      .filter((r) => isReservedName(r.name))
      .map((r) => ({ table, id: r.id, userId: r.userId, name: r.name! })),
  );
}
