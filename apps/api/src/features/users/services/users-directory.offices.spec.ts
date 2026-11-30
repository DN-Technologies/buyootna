import type { IdentityStatsService } from '../../../core/trust-signals/identity-stats.service';
import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { ProviderCardsService } from './provider-cards.service';
import {
  orderOfficesForDirectory,
  UsersDirectoryService,
} from './users-directory.service';

// Owner: «مكاتب عقارية» shows the verified offices first, then the highest
// rated (an unverified office sat between two verified ones)
describe('orderOfficesForDirectory', () => {
  const office = (
    id: string,
    isVerified: boolean,
    rating: number,
    reviewsCount = 1,
  ) => ({
    id,
    isVerified,
    rating,
    reviewsCount,
  });

  it('verified first, then the highest rated, then the most reviewed; ties keep their order', () => {
    const ordered = orderOfficesForDirectory([
      office('new-unverified-5', false, 5),
      office('verified-unrated', true, 0, 0),
      office('verified-4.5', true, 4.5),
      office('unverified-unrated', false, 0, 0),
      office('verified-4.5-more-reviews', true, 4.5, 9),
      office('older-verified-unrated', true, 0, 0),
    ]);
    expect(ordered.map((o) => o.id)).toEqual([
      'verified-4.5-more-reviews',
      'verified-4.5',
      'verified-unrated',
      'older-verified-unrated',
      'new-unverified-5',
      'unverified-unrated',
    ]);
  });
});

describe('UsersDirectoryService.findOffices', () => {
  // Newest first, as the database returns them
  const rows = [
    { id: 'o-new', officeData: { isVerified: false } },
    { id: 'o-mid', officeData: { isVerified: true } },
    { id: 'o-old', officeData: { isVerified: true } },
  ];
  const ratings: Record<string, { rating: number; reviewsCount: number }> = {
    'o-new': { rating: 5, reviewsCount: 3 },
    'o-mid': { rating: 0, reviewsCount: 0 },
    'o-old': { rating: 4, reviewsCount: 2 },
  };
  const prisma = {
    identity: {
      findMany: jest.fn(
        (args: { select?: unknown; where: { id?: { in: string[] } } }) =>
          Promise.resolve(
            args.select
              ? rows
              : rows
                  .filter((r) => args.where.id?.in.includes(r.id))
                  // The page comes back in any order from the database
                  .reverse(),
          ),
      ),
    },
  };
  const identityStats = {
    getStats: jest.fn((ids: string[]) =>
      Promise.resolve(new Map(ids.map((id) => [id, ratings[id]]))),
    ),
  };
  const providerCards = {
    formatOfficeCards: jest.fn((identities: { id: string }[]) =>
      Promise.resolve(identities.map((i) => ({ id: i.id }))),
    ),
  };
  const service = new UsersDirectoryService(
    prisma as unknown as PrismaService,
    providerCards as unknown as ProviderCardsService,
    identityStats as unknown as IdentityStatsService,
  );

  it('pages through the verified-then-rated order, not the newest first', async () => {
    const first = await service.findOffices({ page: 1, limit: 2 });
    expect(first.data.map((o) => o.id)).toEqual(['o-old', 'o-mid']);
    expect(first.meta).toMatchObject({ total: 3, hasNextPage: true });

    const second = await service.findOffices({ page: 2, limit: 2 });
    expect(second.data.map((o) => o.id)).toEqual(['o-new']);
    expect(second.meta).toMatchObject({ hasNextPage: false });
  });

  it('a page past the end is empty, without a second query', async () => {
    prisma.identity.findMany.mockClear();
    const empty = await service.findOffices({ page: 9, limit: 2 });
    expect(empty.data).toEqual([]);
    expect(prisma.identity.findMany).toHaveBeenCalledTimes(1);
  });
});
