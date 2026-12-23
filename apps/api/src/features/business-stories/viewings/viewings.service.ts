import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { ChatGateway } from '../../chat/chat.gateway';
import { ChatService } from '../../chat/chat.service';
import { liveStoryWhere, visibleAuthorFor } from '../../stories/stories.mapper';
import { storyVisibleWhere } from '../../stories/stories.visibility';
import { advanceLead } from '../leads/lead-progress';
import { assertListingOpen } from '../listings/listing-state';
import {
  freeSlots,
  isSlot,
  slotRange,
  type ViewingDay,
  type Window,
} from './viewing-slots';
import type { SetViewingAvailabilityDto } from './viewings.dto';
import { noteCampaignAction } from '../campaigns/campaign-stats';

export const VIEWINGS_TEXT = {
  notFound: 'القصة غير موجودة',
  noListing: 'لا يوجد إعلان مرتبط بهذه القصة',
  noHours: 'لم يحدد صاحب الإعلان أوقات المعاينة بعد',
  notASlot: 'هذا الموعد غير متاح',
  taken: 'هذا الموعد لم يعد متاحاً',
  waiting: 'لديك طلب معاينة بانتظار الرد',
};

type Actor = { userId: string; identityId: string };

const BOOKED = ['PENDING', 'ACCEPTED'] as const;

/**
 * Business Stories B3 «حجز معاينة». A company or office sets its weekly
 * viewing hours (Kuwait time); someone watching one of its stories with
 * an active listing of its own picks a free slot; the booking is the
 * chat's appointment proposal (the business accepts, declines or offers
 * another time; the 1-hour reminder already exists), sent on the normal
 * chat path with a viewing link so a partial unique index refuses a
 * second booking of the same slot. The lead moves to VIEWING_REQUESTED.
 */
@Injectable()
export class ViewingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chat: ChatService,
    private readonly gateway: ChatGateway,
  ) {}

  /** The persona's own weekly hours. */
  async availability(actor: Actor) {
    const rows = await this.prisma.viewingWindow.findMany({
      where: { businessIdentityId: actor.identityId },
      orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }],
      select: {
        weekday: true,
        startMinute: true,
        endMinute: true,
        slotMinutes: true,
      },
    });
    return {
      slotMinutes: rows[0]?.slotMinutes ?? 30,
      windows: rows.map(({ weekday, startMinute, endMinute }) => ({
        weekday,
        startMinute,
        endMinute,
      })),
    };
  }

  /** Replaces the persona's weekly hours (none = viewings off). */
  async setAvailability(actor: Actor, dto: SetViewingAvailabilityDto) {
    await this.assertBusiness(actor);
    await this.prisma.$transaction([
      this.prisma.viewingWindow.deleteMany({
        where: { businessIdentityId: actor.identityId },
      }),
      this.prisma.viewingWindow.createMany({
        data: dto.windows.map((w) => ({
          businessIdentityId: actor.identityId,
          weekday: w.weekday,
          startMinute: w.startMinute,
          endMinute: w.endMinute,
          slotMinutes: dto.slotMinutes,
        })),
      }),
    ]);
    return this.availability(actor);
  }

  /**
   * A story's free slots for the next 14 days. `available: false` when the
   * business set no hours (the app offers the chat instead).
   */
  async slots(
    actor: Actor,
    storyId: string,
    now = new Date(),
  ): Promise<{ available: boolean; days: ViewingDay[] }> {
    const story = await this.bookableStory(actor, storyId, now);
    const windows = await this.windowsOf(story.identityId);
    if (windows.length === 0) return { available: false, days: [] };
    const taken = await this.takenSlots(story.identityId, now);
    return { available: true, days: freeSlots(windows, taken, now) };
  }

  async book(
    actor: Actor,
    storyId: string,
    scheduledAt: string,
    now = new Date(),
  ): Promise<{ conversationId: string; scheduledAt: string }> {
    const story = await this.bookableStory(actor, storyId, now);
    const windows = await this.windowsOf(story.identityId);
    if (windows.length === 0)
      throw new ConflictException(VIEWINGS_TEXT.noHours);
    const at = new Date(scheduledAt);
    if (!isSlot(windows, at, now)) {
      throw new BadRequestException(VIEWINGS_TEXT.notASlot);
    }
    // One waiting request per customer and business at a time
    const waiting = await this.prisma.chatProposal.count({
      where: {
        viewingBusinessId: story.identityId,
        status: 'PENDING',
        message: { senderIdentityId: actor.identityId },
      },
    });
    if (waiting > 0) throw new ConflictException(VIEWINGS_TEXT.waiting);

    const conversation = await this.chat.findOrCreateConversation(
      actor.userId,
      actor.identityId,
      story.identityId,
      story.propertyId,
    );
    let sent: Awaited<ReturnType<ChatService['sendMessage']>>;
    try {
      sent = await this.chat.sendMessage(
        actor,
        conversation.id,
        {
          type: 'APPOINTMENT',
          proposal: { scheduledAt: at.toISOString() },
          storyId,
          propertyId: story.propertyId,
        },
        {
          viewing: {
            businessIdentityId: story.identityId,
            storyId,
            propertyId: story.propertyId,
          },
        },
      );
    } catch (error) {
      // Someone else booked this slot a moment earlier
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(VIEWINGS_TEXT.taken);
      }
      throw error;
    }
    const { countered, ...message } = sent;
    await this.gateway.publishSent(
      actor.identityId,
      conversation.id,
      message,
      countered,
    );

    await this.prisma.$transaction(async (tx) => {
      const event = await tx.storyEvent.create({
        data: {
          storyId,
          actorIdentityId: actor.identityId,
          businessIdentityId: story.identityId,
          kind: 'VIEWING_REQUESTED',
          propertyId: story.propertyId,
        },
        select: { id: true },
      });
      await advanceLead(tx, {
        businessIdentityId: story.identityId,
        customerIdentityId: actor.identityId,
        propertyId: story.propertyId,
        storyId,
        to: 'VIEWING_REQUESTED',
        sourceEventId: event.id,
      });
      await noteCampaignAction(tx, storyId, actor.identityId, now);
    });
    return { conversationId: conversation.id, scheduledAt: at.toISOString() };
  }

  /**
   * A live story this persona may see, not its own account's, whose
   * listing is still the author's and active.
   */
  private async bookableStory(actor: Actor, storyId: string, now: Date) {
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
        property: { select: { id: true, status: true, identityId: true } },
      },
    });
    if (!story) throw new NotFoundException(VIEWINGS_TEXT.notFound);
    const p = story.property;
    assertListingOpen(p, story.identityId);
    if (!p || p.status !== 'ACTIVE' || p.identityId !== story.identityId) {
      throw new BadRequestException(VIEWINGS_TEXT.noListing);
    }
    return { identityId: story.identityId, propertyId: p.id };
  }

  private windowsOf(businessIdentityId: string): Promise<Window[]> {
    return this.prisma.viewingWindow.findMany({
      where: { businessIdentityId },
      select: {
        weekday: true,
        startMinute: true,
        endMinute: true,
        slotMinutes: true,
      },
    });
  }

  /** Waiting or accepted bookings of the business in the bookable range. */
  private async takenSlots(businessIdentityId: string, now: Date) {
    const { from, to } = slotRange(now);
    const rows = await this.prisma.chatProposal.findMany({
      where: {
        viewingBusinessId: businessIdentityId,
        status: { in: [...BOOKED] },
        scheduledAt: { gte: from, lt: to },
      },
      select: { scheduledAt: true },
    });
    return rows.map((r) => r.scheduledAt).filter((d): d is Date => d !== null);
  }

  /** Only companies and offices set viewing hours. */
  private async assertBusiness(actor: Actor) {
    const persona = await this.prisma.identity.findUnique({
      where: { id: actor.identityId },
      select: { type: true },
    });
    if (persona?.type !== 'COMPANY' && persona?.type !== 'OFFICE') {
      throw new NotFoundException();
    }
  }
}
