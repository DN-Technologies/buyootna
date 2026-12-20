import { AUDIENCE_TEXT } from './strings';

/** What the author chose; the server resolves the people at publish. */
export interface StoryAudienceChoice {
  mode: 'EVERYONE' | 'ALL_CLIENTS' | 'SELECTED';
  clientIds?: string[];
  listIds?: string[];
  // A2: «شرائح ذكية», worked out by the server at publish
  segmentIds?: string[];
  // D2: picked from the clients the story's ad suits
  match?: { propertyId: string; clientIds: string[] };
  // A4: left out, whatever brought them in
  exclude?: { clientIds?: string[]; listIds?: string[] };
}

const excludedItems = (choice: StoryAudienceChoice) =>
  (choice.exclude?.clientIds?.length ?? 0) + (choice.exclude?.listIds?.length ?? 0);

/** The exclusion part of the publish body, only when something is excluded. */
function excludeBody(choice: StoryAudienceChoice) {
  if (excludedItems(choice) === 0) return {};
  return {
    exclude: {
      clientIds: choice.exclude?.clientIds ?? [],
      listIds: choice.exclude?.listIds ?? [],
    },
  };
}

export const EVERYONE: StoryAudienceChoice = { mode: 'EVERYONE' };

/** «عملاء محددون» with nobody picked: not a story to publish yet. */
export const nothingChosen = (choice: StoryAudienceChoice) =>
  choice.mode === 'SELECTED' &&
  !choice.clientIds?.length &&
  !choice.listIds?.length &&
  !choice.segmentIds?.length &&
  !choice.match?.clientIds.length;

/**
 * D2: the choice with these matches added to it, or (null) without any.
 * Picking matches makes the story private. Taking them off never makes it
 * public: left with nobody, the author chooses again before publishing.
 */
export function withMatch(
  choice: StoryAudienceChoice,
  match: StoryAudienceChoice['match'] | null,
): StoryAudienceChoice {
  if (match) return { ...choice, mode: 'SELECTED', match };
  if (!choice.match) return choice;
  const { match: _removed, ...rest } = choice;
  return rest;
}

/** Another ad linked (or none): its matches aren't this story's any more. */
export const forListing = (choice: StoryAudienceChoice, propertyId: string) =>
  choice.match && choice.match.propertyId !== propertyId ? withMatch(choice, null) : choice;

export const isPrivateChoice = (choice: StoryAudienceChoice | undefined) =>
  !!choice && choice.mode !== 'EVERYONE';

/** The composer's chip: «كل العملاء», «قائمة واحدة و٣ عملاء»… */
export function audienceLabel(choice: StoryAudienceChoice): string {
  if (choice.mode === 'EVERYONE') return AUDIENCE_TEXT.everyone;
  const base =
    choice.mode === 'ALL_CLIENTS'
      ? AUDIENCE_TEXT.allClients
      : AUDIENCE_TEXT.chosen(
          choice.listIds?.length ?? 0,
          choice.clientIds?.length ?? 0,
          choice.segmentIds?.length ?? 0,
          choice.match?.clientIds.length ?? 0,
        ) || AUDIENCE_TEXT.selected;
  const out = excludedItems(choice);
  // «كل العملاء · مستثنى 2»
  return out > 0 ? `${base} · ${AUDIENCE_TEXT.excludedCount(out)}` : base;
}

/** The publish body's part: nothing for everyone (today's request). */
export function audienceBody(choice: StoryAudienceChoice | undefined) {
  if (!choice || choice.mode === 'EVERYONE') return {};
  if (choice.mode === 'ALL_CLIENTS') {
    return { audience: { mode: 'ALL_CLIENTS' as const, ...excludeBody(choice) } };
  }
  return {
    audience: {
      mode: 'SELECTED' as const,
      clientIds: choice.clientIds ?? [],
      listIds: choice.listIds ?? [],
      // Only when chosen: a body without segments is as before A2
      ...(choice.segmentIds?.length ? { segmentIds: choice.segmentIds } : {}),
      ...(choice.match?.clientIds.length ? { match: choice.match } : {}),
      ...excludeBody(choice),
    },
  };
}
