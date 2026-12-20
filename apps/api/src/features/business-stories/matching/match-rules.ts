import type { ClientPreference } from '@prisma/client';

import {
  alertCriteria,
  atLeast,
  type Criterion,
  type MatchableProperty,
  withinBudget,
} from '../../alerts/alert-matching.util';
import type { SharedSearch } from '../preferences/shared-searches';

export type RecordedPreference = Pick<
  ClientPreference,
  | 'intent'
  | 'categories'
  | 'governorateIds'
  | 'areaIds'
  | 'budgetMin'
  | 'budgetMax'
  | 'bedsMin'
>;

/** How a listing fits what one source says the client wants. */
export interface SourceMatch {
  // What the business noted, or a search the client shares with it
  source: 'recorded' | 'shared';
  criteria: Criterion[];
  // «٨/١٠ شروط»: every criterion weighs the same
  matched: number;
  stated: number;
}

/** What the business noted, criterion by criterion; unstated ones aren't listed. */
export function recordedCriteria(
  p: RecordedPreference,
  listing: MatchableProperty,
): Criterion[] {
  const criteria: Criterion[] = [];
  if (p.intent) {
    criteria.push({ key: 'type', met: listing.type === p.intent });
  }
  if (p.areaIds.length || p.governorateIds.length) {
    // Areas, when noted, are narrower than their governorate
    const met = p.areaIds.length
      ? !!listing.areaId && p.areaIds.includes(listing.areaId)
      : !!listing.governorateId &&
        p.governorateIds.includes(listing.governorateId);
    criteria.push({ key: 'location', met });
  }
  if (p.categories.length) {
    criteria.push({
      key: 'category',
      met: p.categories.includes(listing.category),
    });
  }
  if (p.budgetMin || p.budgetMax) {
    criteria.push({
      key: 'price',
      met:
        (!p.budgetMax || withinBudget(listing.price, p.budgetMax)) &&
        (!p.budgetMin || atLeast(listing.price, p.budgetMin)),
    });
  }
  if (p.bedsMin) {
    criteria.push({ key: 'beds', met: atLeast(listing.beds, p.bedsMin) });
  }
  return criteria;
}

const scored = (
  source: SourceMatch['source'],
  criteria: Criterion[],
): SourceMatch => ({
  source,
  criteria,
  matched: criteria.filter((c) => c.met).length,
  stated: criteria.length,
});

/**
 * Worth suggesting: the deal they want when they said one (a tenant is
 * never offered a sale), and more than half of what they asked for.
 */
const suggested = (m: SourceMatch) =>
  m.matched * 2 > m.stated &&
  !m.criteria.some((c) => c.key === 'type' && !c.met);

/** Better first: the larger share met, then the more criteria met. */
export const compareMatches = (a: SourceMatch, b: SourceMatch) =>
  b.matched * a.stated - a.matched * b.stated || b.matched - a.matched;

/**
 * The client's best source for this listing, or null when none is worth
 * suggesting. As with «كل الشروط» (decision 51) criteria never add up
 * across sources: the score is one note's or one search's.
 */
export function bestMatch(
  listing: MatchableProperty,
  recorded: RecordedPreference | null,
  searches: SharedSearch[],
): SourceMatch | null {
  const matches = [
    ...(recorded
      ? [scored('recorded', recordedCriteria(recorded, listing))]
      : []),
    ...searches.map((s) => scored('shared', alertCriteria(s, listing))),
  ].filter(suggested);
  return matches.sort(compareMatches)[0] ?? null;
}
