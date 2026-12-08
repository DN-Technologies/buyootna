import { AUDIENCE_TEXT } from './strings';

/** What the author chose; the server resolves the people at publish. */
export interface StoryAudienceChoice {
  mode: 'EVERYONE' | 'ALL_CLIENTS' | 'SELECTED';
  clientIds?: string[];
  listIds?: string[];
}

export const EVERYONE: StoryAudienceChoice = { mode: 'EVERYONE' };

export const isPrivateChoice = (choice: StoryAudienceChoice | undefined) =>
  !!choice && choice.mode !== 'EVERYONE';

/** The composer's chip: «كل العملاء», «قائمة واحدة و٣ عملاء»… */
export function audienceLabel(choice: StoryAudienceChoice): string {
  if (choice.mode === 'ALL_CLIENTS') return AUDIENCE_TEXT.allClients;
  if (choice.mode === 'SELECTED') {
    return (
      AUDIENCE_TEXT.chosen(choice.listIds?.length ?? 0, choice.clientIds?.length ?? 0) ||
      AUDIENCE_TEXT.selected
    );
  }
  return AUDIENCE_TEXT.everyone;
}

/** The publish body's part: nothing for everyone (today's request). */
export function audienceBody(choice: StoryAudienceChoice | undefined) {
  if (!choice || choice.mode === 'EVERYONE') return {};
  if (choice.mode === 'ALL_CLIENTS') return { audience: { mode: 'ALL_CLIENTS' as const } };
  return {
    audience: {
      mode: 'SELECTED' as const,
      clientIds: choice.clientIds ?? [],
      listIds: choice.listIds ?? [],
    },
  };
}
