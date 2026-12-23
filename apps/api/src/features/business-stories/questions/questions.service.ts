import {
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { assertCleanContent } from '../../../core/content-filter/content-filter';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { liveStoryWhere, visibleAuthorFor } from '../../stories/stories.mapper';
import { storyVisibleWhere } from '../../stories/stories.visibility';
import { QuestionsNotifier } from './questions.notifier';
import { noteCampaignAction } from '../campaigns/campaign-stats';

/** Questions a persona may ask on one story per hour (spam guard). */
export const QUESTIONS_PER_STORY_HOURLY = 5;

export const QUESTIONS_TEXT = {
  notFound: 'القصة غير موجودة',
  closed: 'الأسئلة مغلقة على هذه القصة',
  tooMany: 'أرسلت أسئلة كثيرة على هذه القصة، حاول بعد قليل',
};

type Actor = { userId: string; identityId: string };

/** «الأسئلة» on a story as one persona sees it. */
export interface StoryQuestionsState {
  storyId: string;
  enabled: boolean;
  // The persona's own story: its waiting questions are counted
  mine: boolean;
  publicCount: number;
  pendingCount: number | null;
}

/**
 * A public answer as anyone sees it. Never the asker: no name, photo or id,
 * in any response (C3 anonymity; questions.service.spec checks the shape).
 */
export interface PublicAnswer {
  id: string;
  question: string;
  answer: string;
  answeredAt: string;
}

/**
 * Business Stories C3 «الأسئلة», the asking side. A person asks on a live
 * story they may see whose author opened questions (never on their own
 * account's stories); each question is also a QUESTION StoryEvent and
 * tells the business (grouped). Public answers are listed for anyone who
 * may see the story, without who asked.
 */
@Injectable()
export class QuestionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifier: QuestionsNotifier,
  ) {}

  async ask(actor: Actor, storyId: string, body: string, now = new Date()) {
    const story = await this.prisma.story.findFirst({
      where: {
        id: storyId,
        ...liveStoryWhere(now),
        ...storyVisibleWhere(actor.identityId),
        identity: {
          ...visibleAuthorFor(actor.userId),
          userId: { not: actor.userId },
        },
      },
      select: {
        identityId: true,
        questionsEnabled: true,
        propertyId: true,
        identity: { select: { userId: true } },
      },
    });
    if (!story) throw new NotFoundException(QUESTIONS_TEXT.notFound);
    if (!story.questionsEnabled) {
      throw new HttpException(QUESTIONS_TEXT.closed, HttpStatus.CONFLICT);
    }
    assertCleanContent(body);

    const recent = await this.prisma.storyQuestion.count({
      where: {
        askerIdentityId: actor.identityId,
        storyId,
        createdAt: { gt: new Date(now.getTime() - 60 * 60 * 1000) },
      },
    });
    if (recent >= QUESTIONS_PER_STORY_HOURLY) {
      throw new HttpException(
        QUESTIONS_TEXT.tooMany,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const [question] = await this.prisma.$transaction([
      this.prisma.storyQuestion.create({
        data: {
          storyId,
          askerIdentityId: actor.identityId,
          businessIdentityId: story.identityId,
          body,
        },
        select: { id: true },
      }),
      this.prisma.storyEvent.create({
        data: {
          storyId,
          actorIdentityId: actor.identityId,
          businessIdentityId: story.identityId,
          kind: 'QUESTION',
          propertyId: story.propertyId,
        },
      }),
    ]);
    await noteCampaignAction(this.prisma, storyId, actor.identityId, now);
    await this.notifier.asked({
      businessIdentityId: story.identityId,
      businessUserId: story.identity.userId,
      now,
    });
    return { id: question.id };
  }

  /** «الأسئلة» on these stories: the persona's own ones, or live visible ones. */
  async forStories(
    actor: Actor,
    storyIds: string[],
    now = new Date(),
  ): Promise<{ stories: StoryQuestionsState[] }> {
    if (storyIds.length === 0) return { stories: [] };
    const stories = await this.prisma.story.findMany({
      where: {
        id: { in: storyIds },
        OR: [
          { identityId: actor.identityId, status: { not: 'DELETED' } },
          this.visibleStory(actor, now),
        ],
      },
      select: { id: true, identityId: true, questionsEnabled: true },
    });
    if (stories.length === 0) return { stories: [] };
    const ids = stories.map((s) => s.id);
    const grouped = await this.prisma.storyQuestion.groupBy({
      by: ['storyId', 'state'],
      where: {
        storyId: { in: ids },
        state: { in: ['ANSWERED_PUBLIC', 'PENDING'] },
      },
      _count: { _all: true },
    });
    const count = (storyId: string, state: string) =>
      grouped.find((g) => g.storyId === storyId && g.state === state)?._count
        ._all ?? 0;
    return {
      stories: stories.map((s) => {
        const mine = s.identityId === actor.identityId;
        return {
          storyId: s.id,
          enabled: s.questionsEnabled,
          mine,
          publicCount: count(s.id, 'ANSWERED_PUBLIC'),
          pendingCount: mine ? count(s.id, 'PENDING') : null,
        };
      }),
    };
  }

  /** «أسئلة وأجوبة»: a story's public answers, newest first, without askers. */
  async publicAnswers(
    actor: Actor,
    storyId: string,
    now = new Date(),
  ): Promise<{ items: PublicAnswer[] }> {
    const story = await this.prisma.story.findFirst({
      where: {
        id: storyId,
        OR: [
          { identityId: actor.identityId, status: { not: 'DELETED' } },
          this.visibleStory(actor, now),
        ],
      },
      select: { id: true },
    });
    if (!story) throw new NotFoundException(QUESTIONS_TEXT.notFound);
    const rows = await this.prisma.storyQuestion.findMany({
      where: { storyId, state: 'ANSWERED_PUBLIC' },
      orderBy: [{ answeredAt: 'desc' }, { id: 'desc' }],
      take: 100,
      // Nothing about the asker is ever read here
      select: { id: true, body: true, answer: true, answeredAt: true },
    });
    return {
      items: rows.map((r) => ({
        id: r.id,
        question: r.body,
        answer: r.answer ?? '',
        answeredAt: (r.answeredAt ?? now).toISOString(),
      })),
    };
  }

  /** A live story this persona may see, from an author it may see. */
  private visibleStory(actor: Actor, now: Date) {
    return {
      ...liveStoryWhere(now),
      ...storyVisibleWhere(actor.identityId),
      identity: visibleAuthorFor(actor.userId),
    };
  }
}
