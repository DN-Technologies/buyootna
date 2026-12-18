import type {
  CompanyClientStatus,
  LeadStatus,
  PropertyCategory,
} from '@prisma/client';

import {
  PREFERENCE_FIELDS,
  type SegmentCondition,
  type SegmentRules,
} from './segment-rules';

/**
 * What one source says a client wants: what the business recorded on them
 * (ClientPreference), or one saved search they share with it (D1). Null or
 * empty = not stated.
 */
export interface PreferenceSource {
  intent: string | null;
  categories: PropertyCategory[];
  governorateIds: string[];
  budgetMin: number | null;
  budgetMax: number | null;
  rooms: number | null;
}

/** A client of the book as segments see it. */
export interface SegmentClient {
  clientId: string;
  status: CompanyClientStatus;
  listIds: Set<string>;
  sources: PreferenceSource[];
  leadStatuses: Set<LeadStatus>;
  // Their latest action on the business's stories (F-3 events)
  lastEventAt: Date | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const overlaps = (wanted: string[], values: string[]) =>
  wanted.some((w) => values.includes(w));

/**
 * One wanted-property condition against one source. A source that doesn't
 * state the field doesn't match it (a segment needs evidence).
 */
function sourceMatches(c: SegmentCondition, s: PreferenceSource): boolean {
  switch (c.field) {
    case 'intent':
      return s.intent === c.value;
    case 'category':
      return overlaps(s.categories, c.values);
    case 'governorate':
      return overlaps(s.governorateIds, c.values);
    case 'budget': {
      if (s.budgetMin === null && s.budgetMax === null) return false;
      // The client's range [min, max] meets the segment's
      const lo = s.budgetMin ?? 0;
      const hi = s.budgetMax ?? Infinity;
      return (c.max === null || lo <= c.max) && (c.min === null || hi >= c.min);
    }
    case 'rooms':
      return (
        s.rooms !== null &&
        (c.min === null || s.rooms >= c.min) &&
        (c.max === null || s.rooms <= c.max)
      );
    default:
      return false;
  }
}

function bookMatches(
  c: SegmentCondition,
  client: SegmentClient,
  now: Date,
): boolean {
  switch (c.field) {
    case 'status':
      return c.values.includes(client.status);
    case 'list':
      return c.listIds.some((id) => client.listIds.has(id));
    case 'engaged':
      return (
        !!client.lastEventAt &&
        now.getTime() - client.lastEventAt.getTime() <= c.days * DAY_MS
      );
    case 'leadStatus':
      return c.values.some((v) => client.leadStatuses.has(v));
    default:
      return false;
  }
}

/**
 * The rules as they apply now: a list condition keeps only lists that still
 * exist, and one left with none is dropped («قائمة محذوفة»).
 */
export function liveConditions(
  rules: SegmentRules,
  existingListIds: Set<string>,
): SegmentCondition[] {
  return rules.conditions.flatMap((c): SegmentCondition[] => {
    if (c.field !== 'list') return [c];
    const listIds = c.listIds.filter((id) => existingListIds.has(id));
    return listIds.length ? [{ field: 'list', listIds }] : [];
  });
}

/**
 * Whether a client is in the segment. Owner decision 51: what the business
 * recorded and the searches the client shares both count. With «كل الشروط»
 * the wanted-property conditions must all hold in one source (so «بيع» from
 * one search and «حولي» from another don't add up); with «أي شرط» any one
 * condition in any source is enough. No conditions left matches nobody.
 */
export function clientMatches(
  op: SegmentRules['op'],
  conditions: SegmentCondition[],
  client: SegmentClient,
  now: Date,
): boolean {
  if (conditions.length === 0) return false;
  const wanted = conditions.filter((c) => PREFERENCE_FIELDS.has(c.field));
  const book = conditions.filter((c) => !PREFERENCE_FIELDS.has(c.field));
  if (op === 'ANY') {
    return (
      book.some((c) => bookMatches(c, client, now)) ||
      wanted.some((c) => client.sources.some((s) => sourceMatches(c, s)))
    );
  }
  return (
    book.every((c) => bookMatches(c, client, now)) &&
    (wanted.length === 0 ||
      client.sources.some((s) => wanted.every((c) => sourceMatches(c, s))))
  );
}
