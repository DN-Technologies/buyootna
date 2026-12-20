import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { CompanyClientsService } from '../../company-clients/company-clients.service';
import { reachableUserWhere } from '../audience/reachable-user';
import { computeStoryAudience } from '../audience/story-audience.resolver';
import {
  countCriteria,
  type CriterionCount,
  type Engagement,
  engagementByListing,
  type SentStory,
} from './insight-rules';
import {
  loadMatchBook,
  MATCH_LISTING_SELECT,
  matchBook,
} from './matching-clients';

/** A story's row is purged about 31 days after it's published. */
export const INSIGHTS_DAYS = 30;
/** Live ads matched with the book, newest first. */
export const INSIGHTS_MAX_LIVE = 100;

const INSIGHT_LISTING_SELECT = {
  ...MATCH_LISTING_SELECT,
  id: true,
  location: true,
} satisfies Prisma.PropertySelect;
type ListingRow = Prisma.PropertyGetPayload<{
  select: typeof INSIGHT_LISTING_SELECT;
}>;

export interface ListingInsight {
  // Null: stories about ads the business has deleted, together
  listing: {
    id: string;
    type: string;
    category: string;
    location: string;
    active: boolean;
  } | null;
  // Clients it suits now, as «عملاء مطابقون» counts them; null: not live
  matched: number | null;
  criteria: CriterionCount[];
  // Null: no story was sent to its matches in the last INSIGHTS_DAYS
  engagement: Engagement | null;
}

export interface MatchingInsights {
  days: number;
  // More live ads than were matched with the book (the newest were)
  liveTotal: number;
  liveChecked: number;
  listings: ListingInsight[];
}

/**
 * Business Stories D3 «المطابقة»: for each of the business's ads, how many
 * of its clients it suits now and on what, and what the stories sent to
 * its matches brought. Counts only, worked out when asked: nothing is
 * stored. Every number counts people the business already sees by name
 * (in «عملاء مطابقون», a story's viewers, its leads and chats), and none
 * counts a blocked or disabled account.
 */
@Injectable()
export class MatchingInsightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clients: CompanyClientsService,
  ) {}

  async forBusiness(
    businessId: string,
    now = new Date(),
  ): Promise<MatchingInsights> {
    const { userId } = await this.clients.companyOf(businessId);
    const live = { identityId: businessId, status: 'ACTIVE' as const };
    const [stories, newest, liveTotal] = await Promise.all([
      this.sentStories(businessId, userId, now),
      this.prisma.property.findMany({
        where: live,
        orderBy: { createdAt: 'desc' },
        take: INSIGHTS_MAX_LIVE,
        select: INSIGHT_LISTING_SELECT,
      }),
      this.prisma.property.count({ where: live }),
    ]);

    // Ads with stories count even when closed, or past the newest
    const known = new Set(newest.map((l) => l.id));
    const others = [
      ...new Set(stories.flatMap((s) => (s.listingId ? [s.listingId] : []))),
    ].filter((id) => !known.has(id));
    const storied = others.length
      ? await this.prisma.property.findMany({
          where: { id: { in: others }, identityId: businessId },
          select: INSIGHT_LISTING_SELECT,
        })
      : [];
    const listings = new Map([...newest, ...storied].map((l) => [l.id, l]));
    const owned = stories.map((s) => ({
      ...s,
      listingId: s.listingId && listings.has(s.listingId) ? s.listingId : null,
    }));

    const [engagement, suited] = await Promise.all([
      this.engagement(owned),
      this.suitedNow(
        businessId,
        [...listings.values()].filter((l) => l.status === 'ACTIVE'),
      ),
    ]);

    const rows = [...listings.values(), ...(engagement.has(null) ? [null] : [])]
      .map((l) => ({
        l,
        sent: engagement.get(l?.id ?? null),
        matches: l ? suited.get(l.id) : undefined,
      }))
      .filter(({ sent, matches }) => sent || matches?.length)
      .sort(
        (a, b) =>
          // Deleted ads last, then the latest story, then who it suits
          Number(!a.l) - Number(!b.l) ||
          (b.sent?.lastAt ?? 0) - (a.sent?.lastAt ?? 0) ||
          (b.matches?.length ?? 0) - (a.matches?.length ?? 0),
      );
    return {
      days: INSIGHTS_DAYS,
      liveTotal,
      liveChecked: newest.length,
      listings: rows.map(({ l, sent, matches }) => ({
        listing: l && {
          id: l.id,
          type: l.type,
          category: l.category,
          location: l.location,
          active: l.status === 'ACTIVE',
        },
        matched: matches?.length ?? null,
        criteria: countCriteria(matches ?? []),
        engagement: sent
          ? {
              stories: sent.stories,
              sent: sent.sent,
              viewed: sent.viewed,
              interested: sent.interested,
              viewings: sent.viewings,
            }
          : null,
      })),
    };
  }

  /** Its stories of the last days sent to matches, with those people. */
  private async sentStories(
    businessId: string,
    userId: string,
    now: Date,
  ): Promise<SentStory[]> {
    const matched: Prisma.StoryAudienceMemberWhereInput = {
      reason: 'match',
      viewer: { user: reachableUserWhere(userId) },
    };
    const rows = await this.prisma.story.findMany({
      where: {
        identityId: businessId,
        status: 'ACTIVE',
        publishedAt: {
          gte: new Date(now.getTime() - INSIGHTS_DAYS * 24 * 60 * 60 * 1000),
        },
        audienceMembers: { some: matched },
      },
      select: {
        id: true,
        propertyId: true,
        publishedAt: true,
        audienceMembers: {
          where: matched,
          select: { viewerIdentityId: true },
        },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      listingId: r.propertyId,
      publishedAt: r.publishedAt,
      matched: r.audienceMembers.map((m) => m.viewerIdentityId),
    }));
  }

  private async engagement(stories: SentStory[]) {
    const storyId = { in: stories.map((s) => s.id) };
    const [views, events] = stories.length
      ? await Promise.all([
          this.prisma.storyView.findMany({
            where: { storyId },
            select: { storyId: true, viewerIdentityId: true },
          }),
          this.prisma.storyEvent.findMany({
            where: {
              storyId,
              kind: { in: ['INTERESTED', 'VIEWING_REQUESTED'] },
            },
            select: { storyId: true, actorIdentityId: true, kind: true },
          }),
        ])
      : [[], []];
    const did = (kind: string) =>
      events
        .filter((e) => e.kind === kind)
        .map((e) => ({ storyId: e.storyId, identityId: e.actorIdentityId }));
    return engagementByListing(stories, {
      views: views.map((v) => ({
        storyId: v.storyId,
        identityId: v.viewerIdentityId,
      })),
      interests: did('INTERESTED'),
      viewings: did('VIEWING_REQUESTED'),
    });
  }

  /** Per live ad, the matches «عملاء مطابقون» would list (D2's total). */
  private async suitedNow(businessId: string, live: ListingRow[]) {
    if (live.length === 0) return new Map<string, never>();
    const book = await loadMatchBook(this.prisma, businessId);
    const found = live.map((l) => ({ id: l.id, matches: matchBook(l, book) }));
    const clientIds = [
      ...new Set(found.flatMap((f) => f.matches.map((m) => m.entry.id))),
    ];
    const audience = clientIds.length
      ? await computeStoryAudience(this.prisma, businessId, {
          mode: 'SELECTED',
          clientIds,
        })
      : null;
    const reached = new Set(audience?.members.map((m) => m.clientId));
    return new Map(
      found.map((f) => [
        f.id,
        f.matches.filter((m) => reached.has(m.entry.id)).map((m) => m.match),
      ]),
    );
  }
}
