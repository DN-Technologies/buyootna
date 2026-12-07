import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import {
  collectPropertyLinks,
  StoryListingCardsService,
} from '../story-listing-cards.service';

const link = (id: string) => ({
  id,
  type: 'SALE',
  category: 'APARTMENT',
  location: 'حولي',
  coverUrl: null,
});

// A feed page: authors → stories → property, as the app gets it
const page = () => ({
  snapshotAt: '2026-12-08T10:00:00.000Z',
  authors: [
    {
      author: { identityId: 'a' },
      stories: [{ id: 's1', property: link('p1') }],
    },
    {
      author: { identityId: 'b' },
      stories: [
        { id: 's2', property: link('p1') },
        { id: 's3', property: null },
        { id: 's4', property: link('p2') },
      ],
    },
  ],
  nextCursor: null,
});

function setup(enabled: boolean) {
  const findMany = jest.fn().mockResolvedValue([
    { id: 'p1', price: 85000, areaSize: 120.5, beds: 3, baths: null },
    { id: 'p2', price: null, areaSize: null, beds: 1, baths: 1 },
  ]);
  const isEnabled = jest.fn().mockResolvedValue(enabled);
  const service = new StoryListingCardsService(
    { property: { findMany } } as unknown as PrismaService,
    { isEnabled } as unknown as FeatureFlagsService,
  );
  return { service, findMany, isEnabled };
}

describe('StoryListingCardsService (Business Stories B1)', () => {
  it('leaves the answer exactly as it was, with no query, while the flag is off', async () => {
    const { service, findMany, isEnabled } = setup(false);
    const before = page();
    const after = await service.fill('user-1', Promise.resolve(page()));
    expect(after).toEqual(before);
    expect(JSON.stringify(after)).toBe(JSON.stringify(before));
    expect(findMany).not.toHaveBeenCalled();
    expect(isEnabled).toHaveBeenCalledWith('business-stories', 'user-1');
  });

  it('fills every linked listing with one query while the flag is on', async () => {
    const { service, findMany } = setup(true);
    const after = await service.fill('user-1', page());
    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: ['p1', 'p2'] } } }),
    );
    expect(after.authors[0].stories[0].property).toMatchObject({
      price: 85000,
      areaSize: 120.5,
      beds: 3,
      baths: null,
    });
    expect(after.authors[1].stories[2].property).toMatchObject({
      price: null,
      beds: 1,
      baths: 1,
    });
    expect(after.authors[1].stories[1].property).toBeNull();
  });

  it('skips the query when no story links a listing', async () => {
    const { service, findMany } = setup(true);
    await service.fill('user-1', { stories: [{ id: 's', property: null }] });
    expect(findMany).not.toHaveBeenCalled();
  });

  it('finds links at any depth and ignores look-alike objects', () => {
    expect(
      collectPropertyLinks({
        highlights: [{ items: [{ story: { property: link('x') } }] }],
        property: { id: 'not-a-link' },
      }).map((l) => l.id),
    ).toEqual(['x']);
  });
});
