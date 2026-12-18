import {
  clientMatches,
  liveConditions,
  type PreferenceSource,
  type SegmentClient,
} from '../segments/segment-matcher';
import type { SegmentCondition } from '../segments/segment-rules';

const NOW = new Date('2026-12-18T10:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;

const source = (over: Partial<PreferenceSource> = {}): PreferenceSource => ({
  intent: null,
  categories: [],
  governorateIds: [],
  budgetMin: null,
  budgetMax: null,
  rooms: null,
  ...over,
});
const client = (over: Partial<SegmentClient> = {}): SegmentClient => ({
  clientId: 'c1',
  status: 'ACTIVE',
  listIds: new Set(),
  sources: [],
  leadStatuses: new Set(),
  lastEventAt: null,
  ...over,
});
const all = (conditions: SegmentCondition[], c: SegmentClient) =>
  clientMatches('ALL', conditions, c, NOW);
const any = (conditions: SegmentCondition[], c: SegmentClient) =>
  clientMatches('ANY', conditions, c, NOW);

describe('clientMatches (A2)', () => {
  const buyer = source({
    intent: 'SALE',
    categories: ['APARTMENT'],
    governorateIds: ['farwaniya'],
    budgetMin: 250000,
    budgetMax: 300000,
    rooms: 3,
  });

  it.each<[string, SegmentCondition, boolean]>([
    ['intent', { field: 'intent', value: 'SALE' }, true],
    ['other intent', { field: 'intent', value: 'RENT' }, false],
    ['category', { field: 'category', values: ['VILLA', 'APARTMENT'] }, true],
    ['other category', { field: 'category', values: ['VILLA'] }, false],
    ['governorate', { field: 'governorate', values: ['farwaniya'] }, true],
    ['budget overlapping', { field: 'budget', min: 200000, max: 260000 }, true],
    ['budget below theirs', { field: 'budget', min: null, max: 200000 }, false],
    ['budget above theirs', { field: 'budget', min: 310000, max: null }, false],
    ['rooms at least', { field: 'rooms', min: 3, max: null }, true],
    ['rooms at most', { field: 'rooms', min: null, max: 2 }, false],
  ])('%s', (_, condition, expected) => {
    expect(all([condition], client({ sources: [buyer] }))).toBe(expected);
  });

  it('a field nobody stated matches nothing', () => {
    const empty = client({ sources: [source()] });
    for (const c of [
      { field: 'intent', value: 'SALE' },
      { field: 'budget', min: 0, max: 1e9 },
      { field: 'rooms', min: 0, max: null },
    ] as SegmentCondition[]) {
      expect(all([c], empty)).toBe(false);
    }
  });

  it('a shared search with only a top price is a budget up to it', () => {
    const shared = client({ sources: [source({ budgetMax: 500 })] });
    expect(all([{ field: 'budget', min: 400, max: 600 }], shared)).toBe(true);
    expect(all([{ field: 'budget', min: 600, max: null }], shared)).toBe(false);
  });

  it('either counts: what the business recorded or a shared search (decision 51)', () => {
    const recorded = source({ intent: 'RENT', governorateIds: ['hawally'] });
    const shared = source({ intent: 'SALE', governorateIds: ['farwaniya'] });
    const c = client({ sources: [recorded, shared] });
    expect(all([{ field: 'intent', value: 'SALE' }], c)).toBe(true);
    expect(all([{ field: 'intent', value: 'RENT' }], c)).toBe(true);
  });

  it('«كل الشروط»: the wanted property must all hold in one source', () => {
    const c = client({
      sources: [
        source({ intent: 'RENT', governorateIds: ['hawally'] }),
        source({ intent: 'SALE', governorateIds: ['farwaniya'] }),
      ],
    });
    const saleInHawally: SegmentCondition[] = [
      { field: 'intent', value: 'SALE' },
      { field: 'governorate', values: ['hawally'] },
    ];
    expect(all(saleInHawally, c)).toBe(false);
    expect(any(saleInHawally, c)).toBe(true);
  });

  it('book conditions: status, lists, lead stage, recent activity', () => {
    const c = client({
      status: 'FEATURED',
      listIds: new Set(['l1']),
      leadStatuses: new Set(['QUALIFIED']),
      lastEventAt: new Date(NOW.getTime() - 10 * DAY),
    });
    expect(all([{ field: 'status', values: ['FEATURED'] }], c)).toBe(true);
    expect(all([{ field: 'list', listIds: ['l2', 'l1'] }], c)).toBe(true);
    expect(all([{ field: 'leadStatus', values: ['QUALIFIED'] }], c)).toBe(true);
    expect(all([{ field: 'engaged', days: 30 }], c)).toBe(true);
    expect(all([{ field: 'engaged', days: 7 }], c)).toBe(false);
    expect(all([{ field: 'engaged', days: 7 }], client())).toBe(false);
  });

  it('«كل الشروط» needs every condition, «أي شرط» one', () => {
    const c = client({ status: 'FEATURED', sources: [buyer] });
    const conditions: SegmentCondition[] = [
      { field: 'status', values: ['FEATURED'] },
      { field: 'intent', value: 'RENT' },
    ];
    expect(all(conditions, c)).toBe(false);
    expect(any(conditions, c)).toBe(true);
  });

  it('no conditions left matches nobody', () => {
    expect(all([], client())).toBe(false);
    expect(any([], client())).toBe(false);
  });
});

describe('liveConditions (A2)', () => {
  it('a deleted list is ignored; a condition left without lists is dropped', () => {
    expect(
      liveConditions(
        {
          op: 'ALL',
          conditions: [
            { field: 'list', listIds: ['gone', 'l1'] },
            { field: 'list', listIds: ['gone'] },
            { field: 'intent', value: 'SALE' },
          ],
        },
        new Set(['l1']),
      ),
    ).toEqual([
      { field: 'list', listIds: ['l1'] },
      { field: 'intent', value: 'SALE' },
    ]);
  });
});
