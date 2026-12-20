import type { CriterionKey } from '../../alerts/alert-matching.util';
import type { SourceMatch } from './match-rules';

/** «الميزانية: 3 من 4»: of the matched clients who asked for it. */
export interface CriterionCount {
  key: CriterionKey;
  met: number;
  stated: number;
}

/** What the stories sent to an ad's matches brought. People, not taps. */
export interface Engagement {
  stories: number;
  sent: number;
  viewed: number;
  interested: number;
  viewings: number;
}

export interface SentStory {
  id: string;
  // Null: about a listing the business no longer has
  listingId: string | null;
  publishedAt: Date | null;
  // Who it was sent to as a match
  matched: string[];
}

export interface StoryAct {
  storyId: string;
  identityId: string;
}

const CRITERIA_ORDER: CriterionKey[] = [
  'type',
  'location',
  'category',
  'price',
  'areaSize',
  'beds',
  'baths',
  'floors',
  'years',
  'startDate',
];

export function countCriteria(matches: SourceMatch[]): CriterionCount[] {
  const all = matches.flatMap((m) => m.criteria);
  return CRITERIA_ORDER.flatMap((key) => {
    const asked = all.filter((c) => c.key === key);
    return asked.length
      ? [{ key, met: asked.filter((c) => c.met).length, stated: asked.length }]
      : [];
  });
}

/**
 * Per listing, how the people its stories were sent to as matches behaved.
 * Someone counts once per listing however many stories they got, and only
 * for what they did on a story that reached them as a match: the same
 * person on another story, or anyone else on this one, isn't counted.
 */
export function engagementByListing(
  stories: SentStory[],
  acts: { views: StoryAct[]; interests: StoryAct[]; viewings: StoryAct[] },
): Map<string | null, Engagement & { lastAt: number }> {
  const storyOf = new Map(
    stories.map((s) => [s.id, { ...s, matched: new Set(s.matched) }]),
  );
  const peopleByListing = (rows: StoryAct[]) => {
    const people = new Map<string | null, Set<string>>();
    for (const { storyId, identityId } of rows) {
      const story = storyOf.get(storyId);
      if (!story?.matched.has(identityId)) continue;
      const set = people.get(story.listingId) ?? new Set();
      people.set(story.listingId, set.add(identityId));
    }
    return (listingId: string | null) => people.get(listingId)?.size ?? 0;
  };
  const sent = peopleByListing(
    stories.flatMap((s) =>
      s.matched.map((identityId) => ({ storyId: s.id, identityId })),
    ),
  );
  const viewed = peopleByListing(acts.views);
  const interested = peopleByListing(acts.interests);
  const viewings = peopleByListing(acts.viewings);

  return new Map(
    [...new Set(stories.map((s) => s.listingId))].map((id) => {
      const own = stories.filter((s) => s.listingId === id);
      return [
        id,
        {
          stories: own.length,
          sent: sent(id),
          viewed: viewed(id),
          interested: interested(id),
          viewings: viewings(id),
          lastAt: Math.max(...own.map((s) => s.publishedAt?.getTime() ?? 0)),
        },
      ];
    }),
  );
}
