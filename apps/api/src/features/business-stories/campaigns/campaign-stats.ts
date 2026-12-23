import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type StoryEventKind } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { CAMPAIGN_TEXT } from './campaign.rules';

type Db = Prisma.TransactionClient | PrismaService;

/**
 * Business Stories E2: a campaign's numbers. Reach and engagement come
 * from CampaignViewer (one row per persona across all its stories, written
 * as it happens); each story's counts from its views and events while its
 * row is there, then from CampaignStoryResult, saved by the cleanup just
 * before the row goes. Leads: those opened by one of its stories.
 */

/** Views of campaign stories: the viewer counts once for the campaign. */
export async function recordCampaignViewers(
  db: Db,
  stories: { campaignId: string | null }[],
  viewerIdentityId: string,
  now: Date,
): Promise<void> {
  const campaignIds = [
    ...new Set(
      stories.map((s) => s.campaignId).filter((id): id is string => !!id),
    ),
  ];
  if (campaignIds.length === 0) return;
  await db.campaignViewer.createMany({
    data: campaignIds.map((campaignId) => ({
      campaignId,
      viewerIdentityId,
      firstViewedAt: now,
    })),
    skipDuplicates: true,
  });
}

/**
 * A customer acted on a story (interested, details, vote, question,
 * viewing): if it is in a campaign they now count as engaged with it (the
 * first time is kept), and a lead this story just opened for them is the
 * campaign's. Nothing happens for a story in no campaign.
 */
export async function noteCampaignAction(
  db: Db,
  storyId: string,
  actorIdentityId: string,
  now: Date,
): Promise<void> {
  await db.$executeRaw`
    INSERT INTO "CampaignViewer" ("campaignId", "viewerIdentityId", "firstViewedAt", "engagedAt")
    SELECT s."campaignId", ${actorIdentityId}, ${now}, ${now}
    FROM "Story" s
    WHERE s.id = ${storyId} AND s."campaignId" IS NOT NULL
    ON CONFLICT ("campaignId", "viewerIdentityId")
    DO UPDATE SET "engagedAt" = COALESCE("CampaignViewer"."engagedAt", EXCLUDED."engagedAt")`;
  await db.$executeRaw`
    UPDATE "Lead" l SET "campaignId" = s."campaignId"
    FROM "Story" s
    WHERE s.id = ${storyId} AND s."campaignId" IS NOT NULL
      AND l."firstStoryId" = s.id AND l."campaignId" IS NULL
      AND l."customerIdentityId" = ${actorIdentityId}
      AND l."businessIdentityId" = s."identityId"`;
}

/**
 * The cleanup is about to delete these story rows: their campaign numbers
 * are saved first (again on a retry, with the counts of that moment).
 */
export async function saveCampaignResults(
  db: Db,
  storyIds: string[],
): Promise<void> {
  if (storyIds.length === 0) return;
  await db.$executeRaw`
    INSERT INTO "CampaignStoryResult"
      ("campaignId", "storyId", "mediaType", "publishedAt",
       "views", "interested", "details", "questions", "votes", "viewings")
    SELECT s."campaignId", s.id, s."mediaType", s."publishedAt",
      (SELECT count(*)::int FROM "StoryView" v WHERE v."storyId" = s.id),
      (SELECT count(*)::int FROM "StoryEvent" e WHERE e."storyId" = s.id AND e.kind = 'INTERESTED'),
      (SELECT count(*)::int FROM "StoryEvent" e WHERE e."storyId" = s.id AND e.kind = 'DETAILS_REQUESTED'),
      (SELECT count(*)::int FROM "StoryEvent" e WHERE e."storyId" = s.id AND e.kind = 'QUESTION'),
      (SELECT count(*)::int FROM "StoryEvent" e WHERE e."storyId" = s.id AND e.kind = 'POLL_VOTE'),
      (SELECT count(*)::int FROM "StoryEvent" e WHERE e."storyId" = s.id AND e.kind = 'VIEWING_REQUESTED')
    FROM "Story" s
    WHERE s.id IN (${Prisma.join(storyIds)})
      AND s."campaignId" IS NOT NULL AND s."publishedAt" IS NOT NULL
    ON CONFLICT ("campaignId", "storyId") DO UPDATE SET
      "views" = EXCLUDED."views", "interested" = EXCLUDED."interested",
      "details" = EXCLUDED."details", "questions" = EXCLUDED."questions",
      "votes" = EXCLUDED."votes", "viewings" = EXCLUDED."viewings",
      "savedAt" = now()`;
}

export interface CampaignStoryStats {
  storyId: string;
  mediaType: 'IMAGE' | 'VIDEO';
  publishedAt: string | null;
  // LIVE: in its 24 hours; ENDED: past them; DELETED: deleted by the
  // business; GONE: its row is gone, the numbers were saved
  state: 'LIVE' | 'ENDED' | 'DELETED' | 'GONE';
  caption: string | null;
  views: number;
  interested: number;
  // «تفاصيل» requests and questions
  inquiries: number;
  votes: number;
  viewings: number;
}

export interface CampaignStats {
  // Distinct personas who saw at least one of its stories
  reach: number;
  views: number;
  // Of the reach, those who acted on one at least once
  engaged: number;
  // engaged / reach, 0–1 (0 with no reach)
  engagementRate: number;
  interested: number;
  inquiries: number;
  votes: number;
  viewings: number;
  leads: number;
  // Leads at QUALIFIED or CONVERTED
  qualified: number;
  converted: number;
  stories: CampaignStoryStats[];
}

const KIND_FIELD: Partial<
  Record<StoryEventKind, 'interested' | 'inquiries' | 'votes' | 'viewings'>
> = {
  INTERESTED: 'interested',
  DETAILS_REQUESTED: 'inquiries',
  QUESTION: 'inquiries',
  POLL_VOTE: 'votes',
  VIEWING_REQUESTED: 'viewings',
};

@Injectable()
export class CampaignStatsService {
  constructor(private readonly prisma: PrismaService) {}

  /** The «الأداء» tab: the business's own campaign only (else 404). */
  async stats(
    businessId: string,
    id: string,
    now = new Date(),
  ): Promise<CampaignStats> {
    const campaign = await this.prisma.campaign.findFirst({
      where: { id, businessIdentityId: businessId },
      select: { id: true },
    });
    if (!campaign) throw new NotFoundException(CAMPAIGN_TEXT.notFound);

    const [stories, saved, reach, engaged, leads] = await Promise.all([
      this.prisma.story.findMany({
        where: {
          campaignId: id,
          identityId: businessId,
          status: { in: ['ACTIVE', 'DELETED'] },
          publishedAt: { not: null },
        },
        select: {
          id: true,
          status: true,
          mediaType: true,
          publishedAt: true,
          expiresAt: true,
          caption: true,
        },
      }),
      this.prisma.campaignStoryResult.findMany({ where: { campaignId: id } }),
      this.prisma.campaignViewer.count({ where: { campaignId: id } }),
      this.prisma.campaignViewer.count({
        where: { campaignId: id, engagedAt: { not: null } },
      }),
      this.prisma.lead.groupBy({
        by: ['status'],
        where: { campaignId: id, businessIdentityId: businessId },
        _count: { _all: true },
      }),
    ]);

    const ids = stories.map((s) => s.id);
    const [views, events] = ids.length
      ? await Promise.all([
          this.prisma.storyView.groupBy({
            by: ['storyId'],
            where: { storyId: { in: ids } },
            _count: { _all: true },
          }),
          this.prisma.storyEvent.groupBy({
            by: ['storyId', 'kind'],
            where: { storyId: { in: ids } },
            _count: { _all: true },
          }),
        ])
      : [[], []];

    const rows = new Map<string, CampaignStoryStats>();
    for (const s of stories) {
      rows.set(s.id, {
        storyId: s.id,
        mediaType: s.mediaType,
        publishedAt: s.publishedAt?.toISOString() ?? null,
        state:
          s.status === 'DELETED'
            ? 'DELETED'
            : s.expiresAt.getTime() > now.getTime()
              ? 'LIVE'
              : 'ENDED',
        caption: s.caption,
        views: 0,
        interested: 0,
        inquiries: 0,
        votes: 0,
        viewings: 0,
      });
    }
    for (const v of views) {
      const row = rows.get(v.storyId);
      if (row) row.views = v._count._all;
    }
    for (const e of events) {
      const row = rows.get(e.storyId);
      const field = KIND_FIELD[e.kind];
      if (row && field) row[field] += e._count._all;
    }
    // A saved story whose row is somehow still there counts once (live)
    for (const r of saved) {
      if (rows.has(r.storyId)) continue;
      rows.set(r.storyId, {
        storyId: r.storyId,
        mediaType: r.mediaType,
        publishedAt: r.publishedAt?.toISOString() ?? null,
        state: 'GONE',
        caption: null,
        views: r.views,
        interested: r.interested,
        inquiries: r.details + r.questions,
        votes: r.votes,
        viewings: r.viewings,
      });
    }

    const list = [...rows.values()].sort(
      (a, b) =>
        (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '') ||
        a.storyId.localeCompare(b.storyId),
    );
    const sum = (
      f: keyof Pick<
        CampaignStoryStats,
        'views' | 'interested' | 'inquiries' | 'votes' | 'viewings'
      >,
    ) => list.reduce((n, s) => n + s[f], 0);
    const leadsOf = (...statuses: string[]) =>
      leads
        .filter((l) => statuses.length === 0 || statuses.includes(l.status))
        .reduce((n, l) => n + l._count._all, 0);

    return {
      reach,
      views: sum('views'),
      engaged,
      engagementRate: reach ? engaged / reach : 0,
      interested: sum('interested'),
      inquiries: sum('inquiries'),
      votes: sum('votes'),
      viewings: sum('viewings'),
      leads: leadsOf(),
      qualified: leadsOf('QUALIFIED', 'CONVERTED'),
      converted: leadsOf('CONVERTED'),
      stories: list,
    };
  }
}
