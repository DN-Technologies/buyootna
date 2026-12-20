import type { PulseItem } from '@/shared/api/pulse.service';

import {
  badgeText,
  hubButtonLabel,
  hubNeeds,
  hubRowView,
  needsCount,
  notchItems,
} from '../hubItems';
import { startOfKuwaitDay } from '../kuwaitDay';

const billing = (tone: 'red' | 'amber', daysLeft?: number): PulseItem => ({
  kind: 'billing',
  count: 1,
  refId: null,
  tone,
  ...(daysLeft !== undefined && { daysLeft }),
});
const privateRequests: PulseItem = { kind: 'privateRequests', count: 3, refId: null, tone: 'gold' };
const offerAccepted: PulseItem = { kind: 'offerAccepted', count: 1, refId: 'r9', tone: 'gold' };
const publicRequests: PulseItem = { kind: 'publicRequests', count: 2, refId: null, tone: 'gold' };
const myStory: PulseItem = { kind: 'myStory', count: 128, refId: 'me', hoursLeft: 9, tone: 'gold' };
const adCredits = (count: number): PulseItem => ({
  kind: 'adCredits',
  count,
  refId: null,
  tone: count === 0 ? 'red' : 'amber',
});
const adExpiring = (tone: 'gold' | 'amber', count = 1): PulseItem => ({
  kind: 'adExpiring',
  count,
  refId: count === 1 ? 'ad' : null,
  daysLeft: tone === 'amber' ? 0 : 2,
  tone,
});

// As the API sends them: billing, private, accepted, public, story
const COMPANY = [billing('amber', 3), privateRequests, offerAccepted, publicRequests, myStory];
// …and credits, expiring, story
const OFFICE = [adCredits(1), adExpiring('amber', 2), myStory];

describe('notchItems', () => {
  it('without the hub, the notch keeps everything (as before)', () => {
    expect(notchItems(COMPANY, false)).toBe(COMPANY);
    expect(notchItems(OFFICE, false)).toBe(OFFICE);
  });

  it("with the hub, only the story's views and a company's new public requests", () => {
    expect(notchItems(COMPANY, true)).toEqual([publicRequests, myStory]);
    expect(notchItems(OFFICE, true)).toEqual([myStory]);
  });
});

describe('hubNeeds', () => {
  it('company: what waits on it, most urgent first, without the good news', () => {
    expect(hubNeeds(COMPANY).map((i) => i.kind)).toEqual([
      'billing',
      'privateRequests',
      'offerAccepted',
    ]);
  });

  it('company: an overdue bill first, a plan ending soon too', () => {
    const shuffled = [offerAccepted, privateRequests, billing('red')];
    expect(hubNeeds(shuffled).map((i) => i.kind)).toEqual([
      'billing',
      'privateRequests',
      'offerAccepted',
    ]);
  });

  it('office: an ad ending today before one credit left; credits gone first of all', () => {
    expect(hubNeeds([adCredits(1), adExpiring('amber')]).map((i) => i.kind)).toEqual([
      'adExpiring',
      'adCredits',
    ]);
    expect(hubNeeds([adExpiring('amber'), adCredits(0)]).map((i) => i.kind)).toEqual([
      'adCredits',
      'adExpiring',
    ]);
    // One credit left is more pressing than an ad with two days to go
    expect(hubNeeds([adExpiring('gold'), adCredits(1)]).map((i) => i.kind)).toEqual([
      'adCredits',
      'adExpiring',
    ]);
  });

  it("office: its free ads count, so «out of credits» isn't said while one is left", () => {
    expect(hubNeeds([adCredits(0)], { status: 'ready', value: 3 })).toEqual([]);
    expect(hubNeeds([adCredits(0)], { status: 'ready', value: 1 })).toEqual([
      { kind: 'adCredits', count: 1, refId: null, tone: 'amber' },
    ]);
    expect(hubNeeds([adCredits(0)], { status: 'ready', value: 0 })[0]).toMatchObject({
      count: 0,
      tone: 'red',
    });
    // Unknown balance: the pulse's own fact
    expect(hubNeeds([adCredits(0)], { status: 'loading' })[0]).toMatchObject({ count: 0 });
  });

  it('at most four rows', () => {
    const many = [billing('red'), privateRequests, offerAccepted, adExpiring('gold'), adCredits(1)];
    expect(hubNeeds(many)).toHaveLength(4);
  });

  it('nothing waiting: no rows', () => {
    expect(hubNeeds([myStory, publicRequests])).toEqual([]);
  });
});

describe('the count', () => {
  it('counts each request, offer and ad; a bill or the balance is one thing', () => {
    expect(needsCount(hubNeeds(COMPANY))).toBe(1 + 3 + 1);
    expect(needsCount(hubNeeds([adCredits(0), adExpiring('amber', 2)]))).toBe(1 + 2);
    expect(needsCount([])).toBe(0);
  });

  it('9+ above nine', () => {
    expect(badgeText(9)).toBe('9');
    expect(badgeText(10)).toBe('9+');
  });

  it('the label says the count, or that nothing waits', () => {
    expect(hubButtonLabel(null)).toBe('مركز العمل');
    expect(hubButtonLabel(0)).toBe('مركز العمل، لا شيء بانتظارك');
    expect(hubButtonLabel(1)).toBe('مركز العمل، أمر واحد يحتاج ردك');
    expect(hubButtonLabel(2)).toBe('مركز العمل، أمران يحتاجان ردك');
    expect(hubButtonLabel(5)).toBe('مركز العمل، 5 أمور تحتاج ردك');
    expect(hubButtonLabel(12)).toBe('مركز العمل، 12 أمراً يحتاج ردك');
  });
});

describe('hubRowView', () => {
  it('each row opens its screen', () => {
    expect(hubRowView({ ...privateRequests, count: 1, refId: 'q1' }, 'COMPANY').href).toBe(
      '/(company)/(requests)/q1',
    );
    // Several: the requests tab on the private list
    expect(hubRowView(privateRequests, 'COMPANY').href).toEqual({
      pathname: '/(company)/company-requests',
      params: { scope: 'company' },
    });
    expect(hubRowView(offerAccepted, 'COMPANY').href).toBe('/(company)/(requests)/r9');
    expect(hubRowView(billing('red'), 'COMPANY').href).toBe('/company-plans');
    expect(hubRowView(adExpiring('amber'), 'OFFICE').href).toBe('/(office)/office-properties');
    expect(hubRowView(adCredits(0), 'OFFICE').href).toBe('/plans');
  });
});

describe('startOfKuwaitDay', () => {
  it("is Kuwait's midnight (UTC+3)", () => {
    expect(startOfKuwaitDay(new Date('2026-12-20T22:30:00Z')).toISOString()).toBe(
      '2026-12-20T21:00:00.000Z',
    );
    expect(startOfKuwaitDay(new Date('2026-12-20T20:59:00Z')).toISOString()).toBe(
      '2026-12-19T21:00:00.000Z',
    );
  });
});
