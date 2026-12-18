import { AUDIENCE_TEXT } from './strings';

/** What the author chose; the server resolves the people at publish. */
export interface StoryAudienceChoice {
  mode: 'EVERYONE' | 'ALL_CLIENTS' | 'SELECTED';
  clientIds?: string[];
  listIds?: string[];
  // A2: «شرائح ذكية», worked out by the server at publish
  segmentIds?: string[];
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
      ...excludeBody(choice),
    },
  };
}
