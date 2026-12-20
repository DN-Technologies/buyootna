import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { CompanyClientsService } from '../../company-clients/company-clients.service';
import {
  BOOK_PERSON_SELECT,
  bookPerson,
  type BookPerson,
} from '../audience/book-person';
import { computeStoryAudience } from '../audience/story-audience.resolver';
import type { SourceMatch } from './match-rules';
import { matchingClients } from './matching-clients';

/** The best ones listed; the total counts them all. */
export const MATCHES_MAX = 200;

export interface ListingMatches {
  // Clients the listing suits who would see a story sent to them
  total: number;
  // It suits them too, but they aren't in the app
  outsideApp: number;
  matches: (BookPerson & SourceMatch)[];
}

/**
 * Business Stories D2 «عملاء مطابقون»: which of the business's own clients
 * one of its live listings suits, with why. Opt-in data only (decision 5):
 * what the business noted on them, or the searches they share with it now.
 * Only suggested: nothing is saved or sent here.
 */
@Injectable()
export class MatchingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clients: CompanyClientsService,
  ) {}

  async forListing(
    businessId: string,
    propertyId: string,
  ): Promise<ListingMatches> {
    await this.clients.companyOf(businessId);
    const found = await matchingClients(this.prisma, businessId, propertyId);
    if (!found) throw new NotFoundException('الإعلان غير موجود');
    if (found.length === 0) return { total: 0, outsideApp: 0, matches: [] };

    // Exactly who publishing to them would reach (blocked, disabled: out)
    const audience = await computeStoryAudience(this.prisma, businessId, {
      mode: 'SELECTED',
      clientIds: found.map((m) => m.clientId),
    });
    const reached = new Set(audience?.members.map((m) => m.clientId));
    const reachable = found.filter((m) => reached.has(m.clientId));
    const listed = reachable.slice(0, MATCHES_MAX);
    const entries = listed.length
      ? await this.prisma.companyClient.findMany({
          where: {
            id: { in: listed.map((m) => m.clientId) },
            companyIdentityId: businessId,
          },
          select: BOOK_PERSON_SELECT,
        })
      : [];
    const entryOf = new Map(entries.map((e) => [e.id, e]));
    return {
      total: reachable.length,
      outsideApp: audience?.externalClientIds.length ?? 0,
      matches: listed.map((m) => ({
        ...m,
        ...bookPerson(m.clientId, entryOf.get(m.clientId)),
      })),
    };
  }
}
