import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { ChatGateway } from '../../chat/chat.gateway';
import { ChatService } from '../../chat/chat.service';
import { contactPhoneOf } from '../../identities/utils/contact-phone.util';
import { liveStoryWhere, visibleAuthorFor } from '../../stories/stories.mapper';
import { storyVisibleWhere } from '../../stories/stories.visibility';
import { advanceLead } from '../leads/lead-progress';
import { assertListingOpen } from '../listings/listing-state';
import type { DetailsTopic, RequestDetailsDto } from './details.dto';
import { noteCampaignAction } from '../campaigns/campaign-stats';

/** The same request again within this time only opens the chat again. */
export const DETAILS_REPEAT_MS = 60 * 1000;

export const DETAILS_TEXT = {
  notFound: 'القصة غير موجودة',
  noListing: 'لا يوجد إعلان مرتبط بهذه القصة',
  title: 'طلب تفاصيل', // i18n-ok: the chat message's text
  wants: 'المطلوب', // i18n-ok: the chat message's text
  note: 'ملاحظة', // i18n-ok: the chat message's text
  phone: 'للتواصل', // i18n-ok: the chat message's text
  topics: {
    PRICE: 'السعر', // i18n-ok: the chat message's text
    LOCATION: 'الموقع',
    VIEWING: 'المعاينة', // i18n-ok: the chat message's text
    OTHER: 'أخرى', // i18n-ok: the chat message's text
  } satisfies Record<DetailsTopic, string>,
};

/** The chat message the business receives (the listing card rides along). */
export function detailsMessage(
  topics: DetailsTopic[],
  note: string | undefined,
  phone: string | null,
): string {
  const wanted = [...new Set(topics)].map((t) => DETAILS_TEXT.topics[t]);
  return [
    DETAILS_TEXT.title,
    `${DETAILS_TEXT.wants}: ${wanted.join('، ')}`,
    ...(note?.trim() ? [`${DETAILS_TEXT.note}: ${note.trim()}`] : []),
    // Kept left to right inside the Arabic line (else «+965…» shows as
    // «…965+»)
    ...(phone ? [`${DETAILS_TEXT.phone}: \u2066${phone}\u2069`] : []),
  ].join('\n');
}

/**
 * Business Stories C2 «اطلب تفاصيل»: a short request that lands where the
 * business already works, its chat. The person's conversation with the
 * business is reused (or opened), and one message goes through the normal
 * chat path (block and availability rules, banned-word masking) carrying
 * the story and its listing; then the business's lead moves to
 * CONVERSATION. Only on a story the person may see whose listing is still
 * the author's and active. The same request within a minute only opens the
 * chat again (a double tap sends one message).
 */
@Injectable()
export class DetailsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chat: ChatService,
    private readonly gateway: ChatGateway,
  ) {}

  async request(
    actor: { userId: string; identityId: string },
    storyId: string,
    dto: RequestDetailsDto,
    now = new Date(),
  ): Promise<{ conversationId: string; sent: boolean }> {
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
    if (!story) throw new NotFoundException(DETAILS_TEXT.notFound);
    const p = story.property;
    assertListingOpen(p, story.identityId);
    if (!p || p.status !== 'ACTIVE' || p.identityId !== story.identityId) {
      throw new BadRequestException(DETAILS_TEXT.noListing);
    }

    const conversation = await this.chat.findOrCreateConversation(
      actor.userId,
      actor.identityId,
      story.identityId,
      p.id,
    );
    const repeated = await this.prisma.storyEvent.findFirst({
      where: {
        storyId,
        actorIdentityId: actor.identityId,
        kind: 'DETAILS_REQUESTED',
        createdAt: { gt: new Date(now.getTime() - DETAILS_REPEAT_MS) },
      },
      select: { id: true },
    });
    if (repeated) return { conversationId: conversation.id, sent: false };

    const persona = await this.prisma.identity.findUniqueOrThrow({
      where: { id: actor.identityId },
      select: {
        type: true,
        useAccountPhone: true,
        contactPhone: true,
        user: { select: { phone: true } },
      },
    });
    const phone =
      dto.sharePhone === false ? null : contactPhoneOf(persona, persona.user);
    const { countered, ...message } = await this.chat.sendMessage(
      actor,
      conversation.id,
      {
        type: 'TEXT',
        content: detailsMessage(dto.topics, dto.note, phone),
        storyId,
        propertyId: p.id,
      },
    );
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
          kind: 'DETAILS_REQUESTED',
          propertyId: p.id,
        },
        select: { id: true },
      });
      await advanceLead(tx, {
        businessIdentityId: story.identityId,
        customerIdentityId: actor.identityId,
        propertyId: p.id,
        storyId,
        to: 'CONVERSATION',
        sourceEventId: event.id,
      });
      await noteCampaignAction(tx, storyId, actor.identityId, now);
    });
    return { conversationId: conversation.id, sent: true };
  }
}
