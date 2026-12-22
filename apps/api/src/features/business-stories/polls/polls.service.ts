import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import {
  PERSONA_SELECT,
  personaName,
  personaPhoto,
} from '../../company-clients/company-clients.view';
import { liveStoryWhere, visibleAuthorFor } from '../../stories/stories.mapper';
import { storyVisibleWhere } from '../../stories/stories.visibility';
import { noteCampaignAction } from '../campaigns/campaign-stats';

export const POLL_TEXT = {
  notFound: 'الاستطلاع غير موجود',
  badOption: 'اختر أحد الخيارات',
};

type Actor = { userId: string; identityId: string };

/**
 * A poll as one persona sees it. `counts` (votes per answer, in order) is
 * there for the author, and for a voter once they've voted if the author
 * chose to show results; otherwise null.
 */
export interface PollView {
  storyId: string;
  question: string;
  options: string[];
  showResults: boolean;
  mine: boolean;
  myVote: number | null;
  total: number | null;
  counts: number[] | null;
}

export interface PollVoter {
  identityId: string;
  name: string;
  avatarUrl: string | null;
  option: number;
  at: string;
}

const POLL_SELECT = {
  storyId: true,
  question: true,
  options: true,
  showResults: true,
  story: { select: { identityId: true } },
} satisfies Prisma.StoryPollSelect;

type PollRow = Prisma.StoryPollGetPayload<{ select: typeof POLL_SELECT }>;

/** Votes that count: from accounts neither disabled nor blocked. */
const COUNTED_VOTE_WHERE = {
  voter: { user: { isDisabled: false, isBlocked: false } },
} satisfies Prisma.StoryPollVoteWhereInput;

/**
 * Business Stories B2 «استطلاع»: one poll on a company's or office's story,
 * 2–4 answers. A person votes once on a story they may see (the same rule
 * as every story read) and can't change it; each vote is also a POLL_VOTE
 * StoryEvent. The author sees counts and who voted, on live and archived
 * stories; others only on live ones.
 */
@Injectable()
export class PollsService {
  constructor(private readonly prisma: PrismaService) {}

  /** The polls on these stories the persona may see, as it sees them. */
  async forStories(
    actor: Actor,
    storyIds: string[],
    now = new Date(),
  ): Promise<{ polls: PollView[] }> {
    if (storyIds.length === 0) return { polls: [] };
    const rows = await this.prisma.storyPoll.findMany({
      where: {
        storyId: { in: storyIds },
        story: {
          OR: [
            // Its own, archived too
            { identityId: actor.identityId, status: { not: 'DELETED' } },
            this.visibleStory(actor, now),
          ],
        },
      },
      select: POLL_SELECT,
    });
    return { polls: await this.views(actor, rows) };
  }

  /**
   * Votes once. Repeating it (or a parallel tap) returns the poll with the
   * vote already given: a vote is never changed.
   */
  async vote(
    actor: Actor,
    storyId: string,
    option: number,
    now = new Date(),
  ): Promise<PollView> {
    const poll = await this.prisma.storyPoll.findFirst({
      where: {
        storyId,
        story: {
          ...this.visibleStory(actor, now),
          // Not on its own account's stories (any of its profiles)
          identity: {
            ...visibleAuthorFor(actor.userId),
            userId: { not: actor.userId },
          },
        },
      },
      select: {
        ...POLL_SELECT,
        story: { select: { identityId: true, propertyId: true } },
      },
    });
    if (!poll) throw new NotFoundException(POLL_TEXT.notFound);
    if (option >= poll.options.length) {
      throw new ConflictException(POLL_TEXT.badOption);
    }

    try {
      await this.prisma.$transaction([
        this.prisma.storyPollVote.create({
          data: { storyId, voterIdentityId: actor.identityId, option },
        }),
        this.prisma.storyEvent.create({
          data: {
            storyId,
            actorIdentityId: actor.identityId,
            businessIdentityId: poll.story.identityId,
            kind: 'POLL_VOTE',
            propertyId: poll.story.propertyId,
          },
        }),
      ]);
      await noteCampaignAction(this.prisma, storyId, actor.identityId, now);
    } catch (error) {
      // Already voted: the vote stays as it was
      if (!(
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )) {
        throw error;
      }
    }
    const [view] = await this.views(actor, [poll]);
    return view;
  }

  /**
   * Who voted, newest first, optionally on one answer: the author only
   * (anyone else: 404). Accounts disabled or blocked are left out.
   */
  async voters(
    authorIdentityId: string,
    storyId: string,
    query: { option?: number; cursor?: string; limit?: number },
  ): Promise<{ items: PollVoter[]; nextCursor: string | null }> {
    const poll = await this.prisma.storyPoll.findFirst({
      where: { storyId, story: { identityId: authorIdentityId } },
      select: { storyId: true },
    });
    if (!poll) throw new NotFoundException(POLL_TEXT.notFound);
    const take = query.limit ?? 30;
    const rows = await this.prisma.storyPollVote.findMany({
      where: {
        storyId,
        ...COUNTED_VOTE_WHERE,
        ...(query.option !== undefined ? { option: query.option } : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { voterIdentityId: 'desc' }],
      take: take + 1,
      ...(query.cursor
        ? {
            cursor: {
              storyId_voterIdentityId: {
                storyId,
                voterIdentityId: query.cursor,
              },
            },
            skip: 1,
          }
        : {}),
      select: {
        option: true,
        createdAt: true,
        voter: { select: PERSONA_SELECT },
      },
    });
    const page = rows.slice(0, take);
    return {
      items: page.map((r) => ({
        identityId: r.voter.id,
        name: personaName(r.voter),
        avatarUrl: personaPhoto(r.voter),
        option: r.option,
        at: r.createdAt.toISOString(),
      })),
      nextCursor: rows.length > take ? page[page.length - 1].voter.id : null,
    };
  }

  /** A live story this persona may see, from an author it may see. */
  private visibleStory(actor: Actor, now: Date): Prisma.StoryWhereInput {
    return {
      ...liveStoryWhere(now),
      ...storyVisibleWhere(actor.identityId),
      identity: visibleAuthorFor(actor.userId),
    };
  }

  /** The persona's own votes, and the counts where it may see them. */
  private async views(actor: Actor, rows: PollRow[]): Promise<PollView[]> {
    if (rows.length === 0) return [];
    const storyIds = rows.map((r) => r.storyId);
    const myVotes = await this.prisma.storyPollVote.findMany({
      where: { storyId: { in: storyIds }, voterIdentityId: actor.identityId },
      select: { storyId: true, option: true },
    });
    const myVote = new Map(myVotes.map((v) => [v.storyId, v.option]));
    const seesCounts = (r: PollRow) =>
      r.story.identityId === actor.identityId ||
      (myVote.has(r.storyId) && r.showResults);
    const countable = rows.filter(seesCounts).map((r) => r.storyId);
    const grouped = countable.length
      ? await this.prisma.storyPollVote.groupBy({
          by: ['storyId', 'option'],
          where: { storyId: { in: countable }, ...COUNTED_VOTE_WHERE },
          _count: { _all: true },
        })
      : [];

    return rows.map((r) => {
      const mine = r.story.identityId === actor.identityId;
      let counts: number[] | null = null;
      if (seesCounts(r)) {
        counts = r.options.map(() => 0);
        for (const g of grouped) {
          if (g.storyId === r.storyId && g.option < counts.length) {
            counts[g.option] = g._count._all;
          }
        }
      }
      return {
        storyId: r.storyId,
        question: r.question,
        options: r.options,
        showResults: r.showResults,
        mine,
        myVote: myVote.get(r.storyId) ?? null,
        total: counts ? counts.reduce((a, b) => a + b, 0) : null,
        counts,
      };
    });
  }
}
