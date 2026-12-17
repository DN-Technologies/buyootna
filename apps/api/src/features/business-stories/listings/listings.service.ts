import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ListingCloseReason, ListingType } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { ChatGateway } from '../../chat/chat.gateway';
import { ChatService } from '../../chat/chat.service';
import { ChatProposalsService } from '../../chat/services/chat-proposals.service';
import { PropertiesService } from '../../properties/properties.service';
import { liveStoryWhere } from '../../stories/stories.mapper';
import { StoriesService } from '../../stories/stories.service';
import type { CloseOutcome } from './listings.dto';

export const VIEWING_CLOSED_MESSAGE =
  'تم إغلاق هذا الإعلان، ولم تعد المعاينة متاحة.';

type Actor = { userId: string; identityId: string };

/** What a deal on this kind of ad is called («تم البيع», «تم التأجير»…). */
export function dealReason(type: ListingType): ListingCloseReason {
  if (type === 'RENT') return 'RENTED';
  if (type === 'EXCHANGE') return 'EXCHANGED';
  return 'SOLD';
}

/**
 * Business Stories B6 «تم البيع / تم التأجير»: closing one of your ads with
 * the reason, so its live stories say so. The viewing requests still waiting
 * on it are declined, with a line in the chat; accepted ones stay (the two
 * sides already agreed). The plain close (POST /properties/:id/close) is
 * unchanged.
 */
@Injectable()
export class ListingsService {
  private readonly logger = new Logger(ListingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly properties: PropertiesService,
    private readonly stories: StoriesService,
    private readonly chat: ChatService,
    private readonly proposals: ChatProposalsService,
    private readonly gateway: ChatGateway,
  ) {}

  async close(
    actor: Actor,
    propertyId: string,
    outcome: CloseOutcome,
    now = new Date(),
  ): Promise<{ reason: ListingCloseReason; liveStories: number }> {
    const listing = await this.ownListing(actor, propertyId);
    // Its own ownership and «live only» checks, as the plain close
    await this.properties.close(actor.identityId, propertyId);
    const reason = outcome === 'DEAL' ? dealReason(listing.type) : 'OTHER';
    await this.prisma.listingClosing.upsert({
      where: { propertyId },
      create: { propertyId, reason, closedAt: now },
      // Republished since, and closed again
      update: { reason, closedAt: now },
    });
    await this.declineWaitingViewings(actor, propertyId);
    const liveStories = await this.prisma.story.count({
      where: this.liveStoriesOf(actor, propertyId, now),
    });
    return { reason, liveStories };
  }

  /** «حذف القصص»: every live story of this listing, as deleting each. */
  async deleteStories(
    actor: Actor,
    propertyId: string,
    now = new Date(),
  ): Promise<{ deleted: number }> {
    await this.ownListing(actor, propertyId);
    const rows = await this.prisma.story.findMany({
      where: this.liveStoriesOf(actor, propertyId, now),
      select: { id: true },
    });
    for (const { id } of rows) {
      await this.stories.remove(id, actor.identityId, now);
    }
    return { deleted: rows.length };
  }

  private liveStoriesOf(actor: Actor, propertyId: string, now: Date) {
    return {
      identityId: actor.identityId,
      propertyId,
      ...liveStoryWhere(now),
    };
  }

  private async ownListing(actor: Actor, propertyId: string) {
    const listing = await this.prisma.property.findFirst({
      where: { id: propertyId, identityId: actor.identityId },
      select: { type: true },
    });
    if (!listing) throw new NotFoundException('الإعلان غير موجود');
    return listing;
  }

  /** The listing is closed whatever happens here: one failure never stops it. */
  private async declineWaitingViewings(actor: Actor, propertyId: string) {
    const waiting = await this.prisma.chatProposal.findMany({
      where: {
        viewingPropertyId: propertyId,
        viewingBusinessId: actor.identityId,
        status: 'PENDING',
      },
      select: { id: true },
    });
    for (const { id } of waiting) {
      try {
        const answer = await this.proposals.respond(
          actor.identityId,
          id,
          'decline',
        );
        this.gateway.emitMessageUpdated(answer.conversationId, {
          messageId: answer.messageId,
          proposal: answer.proposal,
        });
        const { countered, ...message } = await this.chat.sendMessage(
          actor,
          answer.conversationId,
          { type: 'TEXT', content: VIEWING_CLOSED_MESSAGE },
        );
        await this.gateway.publishSent(
          actor.identityId,
          answer.conversationId,
          message,
          countered,
        );
      } catch (error) {
        this.logger.error(
          `Declining viewing ${id} of closed listing ${propertyId} failed`,
          error as Error,
        );
      }
    }
  }
}
