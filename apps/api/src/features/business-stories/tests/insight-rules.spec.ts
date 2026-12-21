import { countCriteria, engagementByListing } from '../matching/insight-rules';
import type { SourceMatch } from '../matching/match-rules';

const act = (storyId: string, identityId: string) => ({ storyId, identityId });
const none = { views: [], interests: [], viewings: [] };

describe('countCriteria (D3)', () => {
  const match = (criteria: SourceMatch['criteria']): SourceMatch => ({
    source: 'recorded',
    criteria,
    matched: 0,
    stated: 0,
  });

  it('per criterion, only those who asked for it, in a fixed order', () => {
    expect(
      countCriteria([
        match([
          { key: 'beds', met: false },
          { key: 'type', met: true },
        ]),
        match([
          { key: 'type', met: true },
          { key: 'price', met: true },
        ]),
      ]),
    ).toEqual([
      { key: 'type', met: 2, stated: 2 },
      { key: 'price', met: 1, stated: 1 },
      { key: 'beds', met: 0, stated: 1 },
    ]);
    expect(countCriteria([])).toEqual([]);
  });
});

describe('engagementByListing (D3)', () => {
  const story = (id: string, listingId: string | null, matched: string[]) => ({
    id,
    listingId,
    matched,
    publishedAt: new Date(1000),
  });

  it('a person counts once per listing, however many stories and taps', () => {
    const result = engagementByListing(
      [story('s1', 'ad', ['a', 'b']), story('s2', 'ad', ['a'])],
      {
        views: [act('s1', 'a'), act('s2', 'a'), act('s1', 'b')],
        interests: [act('s1', 'a'), act('s2', 'a')],
        viewings: [act('s2', 'a'), act('s2', 'a')],
      },
    );
    expect(result.get('ad')).toEqual({
      stories: 2,
      sent: 2,
      viewed: 2,
      interested: 1,
      viewings: 1,
      lastAt: 1000,
    });
  });

  it('only matches count, and only on a story sent to them', () => {
    const result = engagementByListing(
      [story('s1', 'ad', ['a']), story('s2', 'other', ['b'])],
      {
        ...none,
        // c was picked by hand; b got the other ad's story as a match
        views: [act('s1', 'c'), act('s1', 'b')],
        interests: [act('s1', 'c')],
      },
    );
    expect(result.get('ad')).toMatchObject({
      sent: 1,
      viewed: 0,
      interested: 0,
    });
    expect(result.get('other')).toMatchObject({ sent: 1, viewed: 0 });
  });

  it('deleted listings go together; nothing sent gives nothing', () => {
    const result = engagementByListing(
      [story('s1', null, ['a']), story('s2', null, ['b'])],
      none,
    );
    expect([...result.keys()]).toEqual([null]);
    expect(result.get(null)).toMatchObject({ stories: 2, sent: 2 });
    expect(engagementByListing([], none).size).toBe(0);
  });
});
