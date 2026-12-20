import type { MatchableProperty } from '../../alerts/alert-matching.util';
import {
  bestMatch,
  recordedCriteria,
  type RecordedPreference,
} from '../matching/match-rules';
import type { SharedSearch } from '../preferences/shared-searches';

const listing: MatchableProperty = {
  type: 'SALE',
  category: 'APARTMENT',
  governorateId: 'hawally',
  areaId: 'hawally_1',
  price: 100000,
  areaSize: 200,
  beds: 3,
  baths: 2,
  floors: 1,
  requestYear: null,
  requiredYear: null,
  startDate: null,
};
const noted = (over: Partial<RecordedPreference> = {}): RecordedPreference => ({
  intent: null,
  categories: [],
  governorateIds: [],
  areaIds: [],
  budgetMin: null,
  budgetMax: null,
  bedsMin: null,
  ...over,
});
const search = (over: Partial<SharedSearch> = {}): SharedSearch => ({
  identityId: 'p1',
  type: 'PROPERTIES',
  operationType: 'SALE',
  governorateId: 'hawally',
  areaId: null,
  categoryId: null,
  price: null,
  rentValue: null,
  areaSize: null,
  rooms: null,
  baths: null,
  floors: null,
  requestYear: null,
  requiredYear: null,
  startDate: null,
  endDate: null,
  ...over,
});

describe('recordedCriteria (D2)', () => {
  it.each([
    ['type', noted({ intent: 'SALE' }), true],
    ['type', noted({ intent: 'RENT' }), false],
    ['location', noted({ governorateIds: ['capital', 'hawally'] }), true],
    ['location', noted({ governorateIds: ['capital'] }), false],
    ['location', noted({ areaIds: ['hawally_1'] }), true],
    [
      'location',
      noted({ governorateIds: ['hawally'], areaIds: ['hawally_2'] }),
      false,
    ],
    ['category', noted({ categories: ['VILLA', 'APARTMENT'] }), true],
    ['category', noted({ categories: ['VILLA'] }), false],
    ['price', noted({ budgetMax: 100000 }), true],
    ['price', noted({ budgetMax: 99999 }), false],
    ['price', noted({ budgetMin: 100000 }), true],
    ['price', noted({ budgetMin: 100001, budgetMax: 200000 }), false],
    ['beds', noted({ bedsMin: 3 }), true],
    ['beds', noted({ bedsMin: 4 }), false],
  ])('%s of %j: %s', (key, pref, met) => {
    expect(recordedCriteria(pref, listing)).toEqual([{ key, met }]);
  });

  it('an unknown price or rooms never counts as met', () => {
    const unknown = { ...listing, price: null, beds: null };
    expect(
      recordedCriteria(noted({ budgetMin: 1, bedsMin: 1 }), unknown),
    ).toEqual([
      { key: 'price', met: false },
      { key: 'beds', met: false },
    ]);
  });
});

describe('bestMatch (D2)', () => {
  it('nothing noted or shared, or a note with no criteria: not listed', () => {
    expect(bestMatch(listing, null, [])).toBeNull();
    expect(bestMatch(listing, noted(), [])).toBeNull();
  });

  it('scores met over stated, keeping what is not met', () => {
    const m = bestMatch(
      listing,
      noted({ intent: 'SALE', governorateIds: ['hawally'], bedsMin: 5 }),
      [],
    );
    expect(m).toEqual({
      source: 'recorded',
      matched: 2,
      stated: 3,
      criteria: [
        { key: 'type', met: true },
        { key: 'location', met: true },
        { key: 'beds', met: false },
      ],
    });
  });

  it('another deal is never suggested, however much else fits', () => {
    const rent = { governorateIds: ['hawally'], budgetMax: 1e6, bedsMin: 1 };
    expect(
      bestMatch(listing, noted({ intent: 'RENT', ...rent }), []),
    ).toBeNull();
    expect(
      bestMatch(listing, null, [search({ operationType: 'RENT' })]),
    ).toBeNull();
    expect(bestMatch(listing, noted(rent), [])).not.toBeNull();
  });

  it('half or less of what they asked for is not a match', () => {
    expect(
      bestMatch(listing, noted({ intent: 'SALE', bedsMin: 5 }), []),
    ).toBeNull();
  });

  it('a shared search is judged as its own alert would be', () => {
    const m = bestMatch(listing, null, [
      search({ categoryId: 'apartment', areaId: 'hawally_2', price: 150000 }),
    ]);
    expect(m).toMatchObject({ source: 'shared', matched: 3, stated: 4 });
    expect(m?.criteria).toContainEqual({ key: 'location', met: false });
  });

  it('criteria never add up across sources; the better one is shown', () => {
    // Each alone is half: together they would be all
    expect(
      bestMatch(listing, noted({ categories: ['APARTMENT'], bedsMin: 9 }), [
        search({ operationType: null, governorateId: 'x', price: null }),
      ]),
    ).toBeNull();
    expect(
      bestMatch(
        listing,
        noted({ intent: 'SALE', categories: ['APARTMENT'], bedsMin: 9 }),
        [search()],
      ),
    ).toMatchObject({ source: 'shared', matched: 2, stated: 2 });
  });

  it('equal shares: the one with more criteria met', () => {
    expect(
      bestMatch(listing, noted({ intent: 'SALE' }), [search()]),
    ).toMatchObject({ source: 'shared', matched: 2 });
  });
});
