import { Prisma } from '@prisma/client';

import type { PrismaService } from '../../core/prisma/prisma.service';

/**
 * The one rule for who may see a story (Business Stories A1,
 * docs/business-stories/architecture.md §3): a story for everyone, or one
 * whose author is the viewing profile, or one the viewing profile was
 * resolved into when it was published (StoryAudienceMember). A story of a
 * paused campaign (Business Stories E3, `campaignPausedAt`) is its
 * author's only until the campaign resumes.
 *
 * Every read path a viewer can reach uses it: the feed, rings, an author's
 * stories, recording views, reports, chat replies, Pulse and highlights.
 * It is a data rule, not a feature switch: it applies whatever the
 * `business-stories` flag says. The two versions below must stay the same
 * rule; stories.visibility.spec.ts runs both over the same cases.
 */
export function storyVisibleWhere(
  viewerIdentityId: string,
): Prisma.StoryWhereInput {
  return {
    OR: [
      { identityId: viewerIdentityId },
      {
        campaignPausedAt: null,
        OR: [
          { audience: 'EVERYONE' },
          { audienceMembers: { some: { viewerIdentityId } } },
        ],
      },
    ],
  };
}

/** The same rule as SQL, for the feed's raw query. `s` is the Story alias. */
export function storyVisibleSql(
  viewerIdentityId: string,
  s: Prisma.Sql = Prisma.raw('s'),
): Prisma.Sql {
  return Prisma.sql`(
    ${s}."identityId" = ${viewerIdentityId}
    OR (
      ${s}."campaignPausedAt" IS NULL
      AND (
        ${s}.audience = 'EVERYONE'
        OR EXISTS (
          SELECT 1 FROM "StoryAudienceMember" m
          WHERE m."storyId" = ${s}.id
            AND m."viewerIdentityId" = ${viewerIdentityId}
        )
      )
    )
  )`;
}

/**
 * Highlights are public on the profile: only stories for everyone, and not
 * while their campaign is paused (E3).
 */
export const PUBLIC_STORY_WHERE = {
  audience: 'EVERYONE',
  campaignPausedAt: null,
} satisfies Prisma.StoryWhereInput;

export type PrivateAudience = 'ALL_CLIENTS' | 'SELECTED';

/**
 * For the author's own views: each private story's audience and how many
 * people it was published for. One query, and none when every story is
 * for everyone.
 */
export async function privateAudiences(
  prisma: PrismaService,
  rows: { id: string; audience: string }[],
): Promise<Map<string, { audience: PrivateAudience; audienceCount: number }>> {
  const privateRows = rows.filter((r) => r.audience !== 'EVERYONE');
  if (privateRows.length === 0) return new Map();
  const counts = await prisma.storyAudienceMember.groupBy({
    by: ['storyId'],
    where: { storyId: { in: privateRows.map((r) => r.id) } },
    _count: { _all: true },
  });
  const countOf = new Map(counts.map((c) => [c.storyId, c._count._all]));
  return new Map(
    privateRows.map((r) => [
      r.id,
      {
        audience: r.audience as PrivateAudience,
        audienceCount: countOf.get(r.id) ?? 0,
      },
    ]),
  );
}
