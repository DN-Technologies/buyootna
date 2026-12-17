import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import type { StoryPropertyLinkDto } from '../dto/story-response.dto';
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
  const findStories = jest.fn().mockResolvedValue([]);
  const findDrops = jest.fn().mockResolvedValue([]);
  const service = new StoryListingCardsService(
    {
      property: { findMany },
      story: { findMany: findStories },
      storyPriceDrop: { findMany: findDrops },
    } as unknown as PrismaService,
    { isEnabled } as unknown as FeatureFlagsService,
  );
  return { service, findMany, findStories, findDrops, isEnabled };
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

describe('a closed listing on its story (Business Stories B6)', () => {
  const answer = () => ({
    stories: [
      { id: 's1', mediaUrl: 'x', property: null },
      { id: 's2', mediaUrl: 'y', property: link('p1') },
    ],
  });
  const row = (
    status: string,
    reason: string | null,
    identityId: string | null = 'biz',
  ) => ({
    id: 's1',
    identityId: 'biz',
    property: {
      id: 'p9',
      type: 'RENT',
      category: 'APARTMENT',
      location: 'حولي',
      images: ['cover.jpg'],
      status,
      identityId,
      closing: reason ? { reason } : null,
    },
  });

  it.each([
    ['CLOSED', 'RENTED', 'RENTED'],
    ['CLOSED', 'OTHER', 'UNAVAILABLE'],
    // Closed before B6, or by an app without it
    ['CLOSED', null, 'UNAVAILABLE'],
    // Sold, republished, then expired: not a sale
    ['EXPIRED', 'SOLD', 'UNAVAILABLE'],
  ])('%s, reason %s → %s, without a price', async (status, reason, closed) => {
    const { service, findMany, findStories } = setup(true);
    findStories.mockResolvedValue([row(status, reason)]);
    const { stories } = await service.fill('u', answer());
    expect(stories[0].property).toEqual({
      id: 'p9',
      type: 'RENT',
      category: 'APARTMENT',
      location: 'حولي',
      coverUrl: 'cover.jpg',
      closed,
    });
    // The open ones still get their card, the closed one isn't asked for
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: ['p1'] } } }),
    );
    expect(stories[1].property).toMatchObject({ price: 85000 });
  });

  it('a listing that went to someone else shows nothing', async () => {
    const { service, findStories } = setup(true);
    findStories.mockResolvedValue([row('CLOSED', 'SOLD', 'other')]);
    const { stories } = await service.fill('u', answer());
    expect(stories[0].property).toBeNull();
  });

  it('flag off: nothing is asked for or changed', async () => {
    const { service, findStories } = setup(false);
    expect(await service.fill('u', answer())).toEqual(answer());
    expect(findStories).not.toHaveBeenCalled();
  });
});

describe('the old price on a «تخفيض السعر» story (Business Stories B5)', () => {
  const NOW = new Date('2026-12-17T10:00:00.000Z');
  const LIVE = '2026-12-18T09:00:00.000Z';
  const one = (id: string, expiresAt = LIVE) => ({
    stories: [{ id, mediaUrl: 'x', expiresAt, property: link('p1') }],
  });
  // Today's price in setup() is 85000
  const drop = (newPrice: number) => [
    { storyId: 's1', oldPrice: 100000, newPrice },
  ];
  const oldPriceOf = async (
    drops: unknown[],
    answer: ReturnType<typeof one>,
  ) => {
    const { service, findDrops } = setup(true);
    findDrops.mockResolvedValue(drops);
    const { stories } = await service.fill('u', answer, NOW);
    return (stories[0].property as StoryPropertyLinkDto).oldPrice;
  };

  it('shown while today’s price is the one published, or lower still', async () => {
    expect(await oldPriceOf(drop(85000), one('s1'))).toBe(100000);
    expect(await oldPriceOf(drop(90000), one('s1'))).toBe(100000);
  });

  it('gone once the price went back up', async () => {
    expect(await oldPriceOf(drop(80000), one('s1'))).toBeUndefined();
  });

  it('not on another story of the same ad', async () => {
    expect(await oldPriceOf(drop(85000), one('s2'))).toBeUndefined();
  });

  it('not once the story is over (a highlight, the archive)', async () => {
    const over = one('s1', '2026-12-16T09:00:00.000Z');
    expect(await oldPriceOf(drop(85000), over)).toBeUndefined();
  });
});
