import {
  HttpException,
  HttpStatus,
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
import { InterestNotifier } from './interest.notifier';

/** «مهتم» taps a persona may make per hour (spam guard). */
export const INTEREST_HOURLY_LIMIT = 30;

export const INTEREST_TEXT = {
  notFound: 'القصة غير موجودة',
  tooMany: 'حاولت كثيراً، حاول بعد قليل',
};

type Actor = { userId: string; identityId: string };

export interface InterestedPerson {
  identityId: string;
  name: string;
  avatarUrl: string | null;
  at: string;
}

/**
 * Business Stories C1 «مهتم»: a person says they're interested in a
 * company's or office's story. Recorded once per story and person (a
 * StoryEvent), and it opens or moves forward the business's lead for that
 * person and listing (F-4: one lead per business, customer and listing,
 * however many stories they tap). Only on a story the person may see, and
 * never on the person's own account's stories. Withdrawing deletes the
 * event, and the lead too if this tap is what created it.
 */
@Injectable()
export class InterestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifier: InterestNotifier,
  ) {}

  async express(actor: Actor, storyId: string, now = new Date()) {
    const story = await this.prisma.story.findFirst({
      where: {
        id: storyId,
        ...liveStoryWhere(now),
        ...storyVisibleWhere(actor.identityId),
        identity: {
          ...visibleAuthorFor(actor.userId),
          // Not on its own account's stories (any of its profiles)
          userId: { not: actor.userId },
        },
      },
      select: {
        id: true,
        identityId: true,
        identity: { select: { userId: true } },
        property: { select: { id: true, status: true, identityId: true } },
      },
    });
    if (!story) throw new NotFoundException(INTEREST_TEXT.notFound);

    const already = await this.prisma.storyEvent.findFirst({
      where: { storyId, actorIdentityId: actor.identityId, kind: 'INTERESTED' },
      select: { id: true },
    });
    if (already) return { interested: true };

    const recent = await this.prisma.storyEvent.count({
      where: {
        actorIdentityId: actor.identityId,
        kind: 'INTERESTED',
        createdAt: { gt: new Date(now.getTime() - 60 * 60 * 1000) },
      },
    });
    if (recent >= INTEREST_HOURLY_LIMIT) {
      throw new HttpException(
        INTEREST_TEXT.tooMany,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // The lead is about the linked listing while it's still the author's
    // and active (the same rule as the card), else about the business
    const p = story.property;
    const propertyId =
      p && p.status === 'ACTIVE' && p.identityId === story.identityId
        ? p.id
        : null;

    try {
      await this.prisma.$transaction(async (tx) => {
        const event = await tx.storyEvent.create({
          data: {
            storyId,
            actorIdentityId: actor.identityId,
            businessIdentityId: story.identityId,
            kind: 'INTERESTED',
            propertyId,
          },
          select: { id: true },
        });
        const lead = await tx.lead.findFirst({
          where: {
            businessIdentityId: story.identityId,
            customerIdentityId: actor.identityId,
            propertyId,
          },
          select: { id: true, status: true },
        });
        if (!lead) {
          await tx.lead.create({
            data: {
              businessIdentityId: story.identityId,
              customerIdentityId: actor.identityId,
              propertyId,
              firstStoryId: storyId,
              status: 'INTERESTED',
              activities: {
                create: {
                  from: null,
                  to: 'INTERESTED',
                  sourceEventId: event.id,
                },
              },
            },
          });
        } else if (lead.status === 'VIEWED') {
          // Forward only: a lead further along stays where it is
          await tx.lead.update({
            where: { id: lead.id },
            data: {
              status: 'INTERESTED',
              activities: {
                create: {
                  from: 'VIEWED',
                  to: 'INTERESTED',
                  sourceEventId: event.id,
                },
              },
            },
          });
        }
      });
    } catch (error) {
      // A parallel tap won the unique index: same answer
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return { interested: true };
      }
      throw error;
    }

    const persona = await this.prisma.identity.findUnique({
      where: { id: actor.identityId },
      select: PERSONA_SELECT,
    });
    await this.notifier.interested({
      businessIdentityId: story.identityId,
      businessUserId: story.identity.userId,
      storyId,
      actorName: persona ? personaName(persona) : 'عميل',
      now,
    });
    return { interested: true };
  }

  async withdraw(actor: Actor, storyId: string) {
    const event = await this.prisma.storyEvent.findFirst({
      where: { storyId, actorIdentityId: actor.identityId, kind: 'INTERESTED' },
      select: { id: true, businessIdentityId: true, propertyId: true },
    });
    if (!event) return { interested: false };
    await this.prisma.$transaction(async (tx) => {
      await tx.storyEvent.delete({ where: { id: event.id } });
      // The lead goes too only if a «مهتم» is all it ever had: no other
      // «مهتم» of this person for the same business and listing remains,
      // and nothing else happened to it (a status set by a person, a
      // conversation, a viewing request…)
      const stillInterested = await tx.storyEvent.count({
        where: {
          actorIdentityId: actor.identityId,
          businessIdentityId: event.businessIdentityId,
          propertyId: event.propertyId,
          kind: 'INTERESTED',
        },
      });
      if (stillInterested > 0) return;
      const lead = await tx.lead.findFirst({
        where: {
          businessIdentityId: event.businessIdentityId,
          customerIdentityId: actor.identityId,
          propertyId: event.propertyId,
        },
        select: {
          id: true,
          activities: { select: { from: true, to: true, byUserId: true } },
        },
      });
      const onlyInterest =
        !!lead &&
        lead.activities.every(
          (a) => a.to === 'INTERESTED' && a.byUserId === null,
        );
      if (lead && onlyInterest) {
        await tx.lead.delete({ where: { id: lead.id } });
      }
    });
    return { interested: false };
  }

  /** Which of these stories the persona tapped «مهتم» on. */
  async mine(actor: Actor, storyIds: string[]) {
    if (storyIds.length === 0) return { storyIds: [] };
    const rows = await this.prisma.storyEvent.findMany({
      where: {
        storyId: { in: storyIds },
        actorIdentityId: actor.identityId,
        kind: 'INTERESTED',
      },
      select: { storyId: true },
    });
    return { storyIds: rows.map((r) => r.storyId) };
  }

  /**
   * «المهتمون»: who tapped «مهتم» on one of the author's stories, newest
   * first. The author only (anyone else: 404); people whose account is
   * disabled or blocked are left out.
   */
  async interested(
    authorIdentityId: string,
    storyId: string,
  ): Promise<{ total: number; people: InterestedPerson[] }> {
    const story = await this.prisma.story.findFirst({
      where: { id: storyId, identityId: authorIdentityId },
      select: { id: true },
    });
    if (!story) throw new NotFoundException(INTEREST_TEXT.notFound);
    const rows = await this.prisma.storyEvent.findMany({
      where: {
        storyId,
        kind: 'INTERESTED',
        actor: { user: { isDisabled: false, isBlocked: false } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { createdAt: true, actor: { select: PERSONA_SELECT } },
    });
    return {
      total: rows.length,
      people: rows.map((r) => ({
        identityId: r.actor.id,
        name: personaName(r.actor),
        avatarUrl: personaPhoto(r.actor),
        at: r.createdAt.toISOString(),
      })),
    };
  }
}
