import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { BOOK_PERSON_SELECT, bookPerson, type BookPerson } from './book-person';
import type { StoryAudienceDto } from './story-audience.dto';
import { computeStoryAudience } from './story-audience.resolver';

/** People listed in the preview; the count is always the whole audience. */
export const AUDIENCE_PREVIEW_MAX = 200;

export type PreviewReason =
  | { kind: 'all' }
  | { kind: 'client' }
  // D2: picked from the clients the story's listing suits
  | { kind: 'match' }
  | { kind: 'list'; listId: string; name: string }
  // A2: brought in by a smart segment
  | { kind: 'segment'; segmentId: string; name: string };

export interface AudiencePreview {
  // How many will see the story (what publish would write now)
  total: number;
  // Where they come from: «كل العملاء», «عملاء محددون», «عملاء
  // مطابقون», one per list and per segment
  sources: (PreviewReason & { count: number })[];
  // The first AUDIENCE_PREVIEW_MAX, by name, each with why
  members: (BookPerson & { reason: PreviewReason })[];
  // Left out of the list above (the total counts them)
  more: number;
  // A4: chosen but excluded
  excluded: BookPerson[];
  // Chosen but outside the app: they can't see stories
  external: BookPerson[];
}

export const PREVIEW_TEXT = {
  everyone: 'اختر «كل العملاء» أو «عملاء محددون» لعرض الجمهور',
  businessOnly: 'متاح للشركات والمكاتب فقط',
};

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, 'ar');

/**
 * Business Stories A5 «عرض الجمهور»: exactly who a private story would go
 * to if published now, with why, from the same function publish uses
 * (computeStoryAudience). Names come only from the business's own book
 * (its internal name for the client first). Nothing is written.
 */
@Injectable()
export class AudiencePreviewService {
  constructor(private readonly prisma: PrismaService) {}

  async preview(
    businessIdentityId: string,
    choice: StoryAudienceDto,
  ): Promise<AudiencePreview> {
    const identity = await this.prisma.identity.findUnique({
      where: { id: businessIdentityId },
      select: { type: true },
    });
    if (identity?.type !== 'COMPANY' && identity?.type !== 'OFFICE') {
      throw new ForbiddenException(PREVIEW_TEXT.businessOnly);
    }
    const computed = await computeStoryAudience(
      this.prisma,
      businessIdentityId,
      choice,
    );
    if (!computed) throw new BadRequestException(PREVIEW_TEXT.everyone);

    const ids = [
      ...computed.members.map((m) => m.clientId),
      ...computed.excludedClientIds,
      ...computed.externalClientIds,
    ];
    const listIds = [
      ...new Set(
        computed.members
          .filter((m) => m.reason.startsWith('list:'))
          .map((m) => m.reason.slice('list:'.length)),
      ),
    ];
    const segmentIds = [
      ...new Set(
        computed.members
          .filter((m) => m.reason.startsWith('segment:'))
          .map((m) => m.reason.slice('segment:'.length)),
      ),
    ];
    const [entries, lists, segments] = await Promise.all([
      this.prisma.companyClient.findMany({
        where: { id: { in: ids }, companyIdentityId: businessIdentityId },
        select: BOOK_PERSON_SELECT,
      }),
      this.prisma.clientList.findMany({
        where: { id: { in: listIds }, businessIdentityId },
        select: { id: true, name: true },
      }),
      segmentIds.length
        ? this.prisma.audienceSegment.findMany({
            where: { id: { in: segmentIds }, businessIdentityId },
            select: { id: true, name: true },
          })
        : Promise.resolve([] as { id: string; name: string }[]),
    ]);
    const entryOf = new Map(entries.map((e) => [e.id, e]));
    const listName = new Map(lists.map((l) => [l.id, l.name]));
    const segmentName = new Map(
      segments.map((g): [string, string] => [g.id, g.name]),
    );
    const person = (clientId: string) =>
      bookPerson(clientId, entryOf.get(clientId));
    const reasonOf = (reason: string): PreviewReason =>
      reason === 'all'
        ? { kind: 'all' }
        : reason === 'client' || reason === 'match'
          ? { kind: reason }
          : reason.startsWith('segment:')
            ? {
                kind: 'segment',
                segmentId: reason.slice('segment:'.length),
                name: segmentName.get(reason.slice('segment:'.length)) ?? '',
              }
            : {
                kind: 'list',
                listId: reason.slice('list:'.length),
                name: listName.get(reason.slice('list:'.length)) ?? '',
              };

    const counts = new Map<string, number>();
    for (const m of computed.members) {
      counts.set(m.reason, (counts.get(m.reason) ?? 0) + 1);
    }
    const members = computed.members
      .map((m) => ({ ...person(m.clientId), reason: reasonOf(m.reason) }))
      .sort(byName);

    return {
      total: computed.members.length,
      sources: [...counts].map(([reason, count]) => ({
        ...reasonOf(reason),
        count,
      })),
      members: members.slice(0, AUDIENCE_PREVIEW_MAX),
      more: Math.max(0, members.length - AUDIENCE_PREVIEW_MAX),
      excluded: computed.excludedClientIds.map(person).sort(byName),
      external: computed.externalClientIds.map(person).sort(byName),
    };
  }
}
