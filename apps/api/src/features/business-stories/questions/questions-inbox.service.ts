import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type StoryQuestionState } from '@prisma/client';

import { assertCleanContent } from '../../../core/content-filter/content-filter';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { blockedUserIdsFor } from '../../blocks/block.rules';
import { ChatGateway } from '../../chat/chat.gateway';
import { ChatService } from '../../chat/chat.service';
import {
  PERSONA_SELECT,
  personaName,
  personaPhoto,
} from '../../company-clients/company-clients.view';
import type { AnswerMode, InboxTab } from './questions.dto';
import { QuestionsNotifier } from './questions.notifier';

/** After its story ends, a question can still be answered (privately) this long. */
export const ANSWER_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export const INBOX_TEXT = {
  notFound: 'السؤال غير موجود',
  storyNotFound: 'القصة غير موجودة',
  answered: 'تمت الإجابة على هذا السؤال',
  tooLate: 'انتهت مدة الإجابة على هذا السؤال',
  storyEnded: 'انتهت القصة، يمكنك الإجابة بشكل خاص فقط',
  // The chat message a private answer sends
  privateMessage: (question: string, answer: string) =>
    // i18n-ok: chat text
    `سؤالك على قصتنا: «${question}»\n\n${answer}`,
};

const TAB_STATES: Record<InboxTab, StoryQuestionState[]> = {
  PENDING: ['PENDING'],
  ANSWERED: ['ANSWERED_PRIVATE', 'ANSWERED_PUBLIC'],
  HIDDEN: ['HIDDEN'],
};

type Actor = { userId: string; identityId: string };

export interface InboxQuestion {
  id: string;
  body: string;
  state: StoryQuestionState;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  asker: { identityId: string; name: string; avatarUrl: string | null };
  story: { id: string; caption: string | null; live: boolean };
  // Still within its window; publicly only while the story is live
  canAnswer: boolean;
  canAnswerPublicly: boolean;
}

const INBOX_SELECT = {
  id: true,
  body: true,
  state: true,
  answer: true,
  answeredAt: true,
  createdAt: true,
  asker: { select: PERSONA_SELECT },
  story: {
    select: { id: true, caption: true, status: true, expiresAt: true },
  },
} satisfies Prisma.StoryQuestionSelect;

type InboxRow = Prisma.StoryQuestionGetPayload<{
  select: typeof INBOX_SELECT;
}>;

const storyLive = (s: InboxRow['story'], now: Date) =>
  s.status === 'ACTIVE' && s.expiresAt > now;
const inWindow = (s: InboxRow['story'], now: Date) =>
  s.status !== 'DELETED' &&
  s.expiresAt.getTime() + ANSWER_WINDOW_MS > now.getTime();

/**
 * Business Stories C3 «الأسئلة», the business's side: its inbox (waiting,
 * answered, hidden), answering privately (a chat message to the asker, on
 * the normal chat path, so blocks refuse it) or publicly (shown on the
 * story without the asker; the asker is told), hiding, and opening or
 * closing questions on a story. Only the business's own questions; people
 * blocked either way, disabled or blocked accounts are left out.
 */
@Injectable()
export class QuestionsInboxService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chat: ChatService,
    private readonly gateway: ChatGateway,
    private readonly notifier: QuestionsNotifier,
  ) {}

  async inbox(
    actor: Actor,
    query: { tab?: InboxTab; cursor?: string; limit?: number },
    now = new Date(),
  ) {
    const scope = await this.scope(actor);
    const take = query.limit ?? 20;
    const rows = await this.prisma.storyQuestion.findMany({
      where: { ...scope, state: { in: TAB_STATES[query.tab ?? 'PENDING'] } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: take + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
      select: INBOX_SELECT,
    });
    const grouped = await this.prisma.storyQuestion.groupBy({
      by: ['state'],
      where: scope,
      _count: { _all: true },
    });
    const n = (states: StoryQuestionState[]) =>
      grouped
        .filter((g) => states.includes(g.state))
        .reduce((sum, g) => sum + g._count._all, 0);
    const page = rows.slice(0, take);
    return {
      items: page.map((r) => this.toView(r, now)),
      nextCursor: rows.length > take ? page[page.length - 1].id : null,
      counts: {
        PENDING: n(TAB_STATES.PENDING),
        ANSWERED: n(TAB_STATES.ANSWERED),
        HIDDEN: n(TAB_STATES.HIDDEN),
      },
    };
  }

  async answer(
    actor: Actor,
    id: string,
    mode: AnswerMode,
    answer: string,
    now = new Date(),
  ): Promise<InboxQuestion> {
    const q = await this.find(actor, id);
    if (q.state !== 'PENDING') throw new ConflictException(INBOX_TEXT.answered);
    if (!inWindow(q.story, now))
      throw new ConflictException(INBOX_TEXT.tooLate);
    if (mode === 'PUBLIC' && !storyLive(q.story, now)) {
      throw new ConflictException(INBOX_TEXT.storyEnded);
    }
    assertCleanContent(answer);

    // Claimed first: two taps (or two devices) answer once
    const claimed = await this.prisma.storyQuestion.updateMany({
      where: { id, state: 'PENDING' },
      data: {
        state: mode === 'PUBLIC' ? 'ANSWERED_PUBLIC' : 'ANSWERED_PRIVATE',
        answer,
        answeredAt: now,
      },
    });
    if (claimed.count === 0) throw new ConflictException(INBOX_TEXT.answered);

    if (mode === 'PRIVATE') {
      try {
        await this.sendPrivately(actor, q, answer);
      } catch (error) {
        // Not sent (a block, an unavailable account…): still waiting
        await this.prisma.storyQuestion.updateMany({
          where: { id, state: 'ANSWERED_PRIVATE' },
          data: { state: 'PENDING', answer: null, answeredAt: null },
        });
        throw error;
      }
    } else {
      const business = await this.prisma.identity.findUnique({
        where: { id: actor.identityId },
        select: PERSONA_SELECT,
      });
      await this.notifier.answeredPublicly({
        askerIdentityId: q.asker.id,
        askerUserId: q.asker.user.id,
        businessIdentityId: actor.identityId,
        businessName: business ? personaName(business) : '',
        storyId: q.story.id,
      });
    }
    return this.toView(await this.find(actor, id), now);
  }

  /** Hidden: out of the inbox and, if it was public, off the story. */
  async hide(actor: Actor, id: string, now = new Date()) {
    const q = await this.find(actor, id);
    if (q.state !== 'HIDDEN') {
      await this.prisma.storyQuestion.update({
        where: { id },
        data: { state: 'HIDDEN' },
      });
    }
    return this.toView(await this.find(actor, id), now);
  }

  /** «الأسئلة» opened or closed on one of the persona's own stories. */
  async setEnabled(actor: Actor, storyId: string, enabled: boolean) {
    const result = await this.prisma.story.updateMany({
      where: {
        id: storyId,
        identityId: actor.identityId,
        status: { in: ['PENDING', 'ACTIVE'] },
      },
      data: { questionsEnabled: enabled },
    });
    if (result.count === 0) {
      throw new NotFoundException(INBOX_TEXT.storyNotFound);
    }
    return { storyId, enabled };
  }

  private async sendPrivately(actor: Actor, q: InboxRow, answer: string) {
    const conversation = await this.chat.findOrCreateConversation(
      actor.userId,
      actor.identityId,
      q.asker.id,
    );
    const { countered, ...message } = await this.chat.sendMessage(
      actor,
      conversation.id,
      {
        type: 'TEXT',
        // The question is quoted in the text: the chat attaches only the
        // other person's story (a story reply), never the sender's own
        content: INBOX_TEXT.privateMessage(q.body, answer),
      },
    );
    await this.gateway.publishSent(
      actor.identityId,
      conversation.id,
      message,
      countered,
    );
  }

  /** The business's own questions, from askers it may deal with. */
  private async scope(actor: Actor): Promise<Prisma.StoryQuestionWhereInput> {
    const blocked = await blockedUserIdsFor(this.prisma, actor.userId);
    return {
      businessIdentityId: actor.identityId,
      asker: {
        user: {
          isDisabled: false,
          isBlocked: false,
          ...(blocked.length ? { id: { notIn: blocked } } : {}),
        },
      },
    };
  }

  private async find(actor: Actor, id: string): Promise<InboxRow> {
    const row = await this.prisma.storyQuestion.findFirst({
      where: { id, ...(await this.scope(actor)) },
      select: INBOX_SELECT,
    });
    if (!row) throw new NotFoundException(INBOX_TEXT.notFound);
    return row;
  }

  private toView(r: InboxRow, now: Date): InboxQuestion {
    const pending = r.state === 'PENDING';
    return {
      id: r.id,
      body: r.body,
      state: r.state,
      answer: r.answer,
      answeredAt: r.answeredAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
      asker: {
        identityId: r.asker.id,
        name: personaName(r.asker),
        avatarUrl: personaPhoto(r.asker),
      },
      story: {
        id: r.story.id,
        caption: r.story.caption,
        live: storyLive(r.story, now),
      },
      canAnswer: pending && inWindow(r.story, now),
      canAnswerPublicly: pending && storyLive(r.story, now),
    };
  }
}
