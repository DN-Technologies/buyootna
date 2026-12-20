import type { Prisma } from '@prisma/client';

import {
  PERSONA_SELECT,
  personaName,
  personaPhoto,
} from '../../company-clients/company-clients.view';

export interface BookPerson {
  clientId: string;
  name: string;
  avatarUrl: string | null;
}

export const BOOK_PERSON_SELECT = {
  id: true,
  name: true,
  internalName: true,
  clientIdentity: { select: PERSONA_SELECT },
} satisfies Prisma.CompanyClientSelect;

type Entry = Prisma.CompanyClientGetPayload<{
  select: typeof BOOK_PERSON_SELECT;
}>;

/** A client as the audience sheets show them: the business's own name first. */
export function bookPerson(
  clientId: string,
  entry: Entry | undefined,
): BookPerson {
  const persona = entry?.clientIdentity ?? null;
  return {
    clientId,
    name:
      entry?.internalName?.trim() ||
      (persona ? personaName(persona) : null) ||
      entry?.name ||
      'عميل',
    avatarUrl: persona ? personaPhoto(persona) : null,
  };
}
