import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Property } from '@prisma/client';

import { maskBanned } from 'src/core/content-filter/content-filter';
import type { PrismaService } from 'src/core/prisma/prisma.service';

import {
  blockedContactError,
  isBlockedEitherWay,
} from '../../blocks/block.rules';
import type { StoriesMediaService } from '../../stories/stories-media.service';
import { storyVisibleWhere } from '../../stories/stories.visibility';
import { SendMessageDto } from '../dto/send-message.dto';
import {
  type ChatAttachmentsService,
  messageTypeFor,
} from './chat-attachments.service';
import {
  type ChatProposalsService,
  presentProposal,
  type ViewingLink,
} from './chat-proposals.service';
import { presentStoryReply, STORY_REPLY_SELECT } from './chat-story-reply';
import {
  formatChatTime,
  locationOf,
  propertyCard,
  REPLY_SELECT,
  replyPreview,
} from './chat-messages.view';

/**
 * Sending as the sender's persona: the checks (participant, the other side
 * available and not blocked, valid pin, live ad), then the message, its
 * proposal and files in one transaction, which also bumps the
 * conversation and marks it read for the sender.
 */
export class MessageSender {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachments: ChatAttachmentsService,
    private readonly proposals: ChatProposalsService,
    private readonly storyMedia: StoriesMediaService,
  ) {}

  async send(
    sender: { userId: string; identityId: string },
    conversationId: string,
    dto: SendMessageDto,
    // Server-side only (Business Stories B3): an appointment's viewing link
    options: { viewing?: ViewingLink } = {},
  ) {
    const isParticipant = await this.prisma.conversationParticipant.findFirst({
      where: { conversationId, identityId: sender.identityId },
    });

    if (!isParticipant) {
      throw new ForbiddenException('ليس لديك صلاحية للإرسال في هذه المحادثة');
    }

    // The other side suspended their account (or was blocked): no new
    // messages until they're back
    const others = await this.prisma.conversationParticipant.findMany({
      where: { conversationId, identityId: { not: sender.identityId } },
      select: {
        identityId: true,
        identity: {
          select: {
            userId: true,
            user: { select: { isDisabled: true, isBlocked: true } },
          },
        },
      },
    });
    const unavailable = others.some(
      (p) => p.identity.user.isDisabled || p.identity.user.isBlocked,
    );
    if (unavailable) {
      throw new ForbiddenException('هذا الحساب غير متاح حالياً');
    }
    // A block either way between the two accounts: nothing more is sent
    for (const other of others) {
      if (
        await isBlockedEitherWay(
          this.prisma,
          sender.userId,
          other.identity.userId,
        )
      ) {
        throw blockedContactError();
      }
    }
    // Their account was deleted: the message would reach nobody
    if (others.length === 0) {
      throw new ForbiddenException('هذا المستخدم لم يعد متاحاً');
    }

    const type = dto.type || 'TEXT';

    // A map pin needs valid coordinates
    if (type === 'LOCATION') {
      const { latitude: lat, longitude: lng } = dto;
      if (
        typeof lat !== 'number' ||
        typeof lng !== 'number' ||
        Math.abs(lat) > 90 ||
        Math.abs(lng) > 180
      ) {
        throw new BadRequestException('الموقع غير صحيح');
      }
    }

    // A shared ad must be live (the chat's own ad is always fine)
    let sharedProperty: Property | null = null;
    if (dto.propertyId) {
      const conversationProperty = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { propertyId: true },
      });
      sharedProperty = await this.prisma.property.findUnique({
        where: { id: dto.propertyId },
      });
      if (
        !sharedProperty ||
        (sharedProperty.status !== 'ACTIVE' &&
          sharedProperty.id !== conversationProperty?.propertyId)
      ) {
        throw new BadRequestException('الإعلان غير متاح');
      }
    }

    // Appointment / offer details
    const proposalInput =
      type === 'APPOINTMENT' || type === 'OFFER'
        ? this.proposals.parse(type, dto.proposal)
        : null;

    // A reply only to a message of this same conversation; anything else is
    // sent as a plain message
    const replyTo = dto.replyToId
      ? await this.prisma.message.findFirst({
          where: { id: dto.replyToId, conversationId },
          select: REPLY_SELECT,
        })
      : null;

    // A story reply only to a story of the person being written to; anything
    // else is sent as a plain message. Its files may already be gone
    const story =
      typeof dto.storyId === 'string'
        ? await this.prisma.story.findFirst({
            where: {
              id: dto.storyId,
              identityId: { in: others.map((o) => o.identityId) },
              status: 'ACTIVE',
              mediaDeletedAt: null,
              // A private story only by one of its people
              ...storyVisibleWhere(sender.identityId),
            },
            select: STORY_REPLY_SELECT,
          })
        : null;

    return await this.prisma.$transaction(async (tx) => {
      const message = await tx.message.create({
        data: {
          conversationId,
          senderId: sender.userId,
          senderIdentityId: sender.identityId,
          type,
          // Banned words are masked, not refused (Guideline 1.2)
          content: dto.content ? maskBanned(dto.content) : null,
          imageUrl: dto.imageUrl || null,
          propertyId: dto.propertyId || null,
          replyToId: replyTo?.id ?? null,
          storyId: story?.id ?? null,
          storyMediaType: story?.mediaType ?? null,
          ...(type === 'LOCATION'
            ? {
                latitude: dto.latitude,
                longitude: dto.longitude,
                locationLabel: dto.locationLabel?.trim().slice(0, 200) || null,
              }
            : {}),
        },
      });

      const proposal = proposalInput
        ? await this.proposals.createFor(tx, {
            identityId: sender.identityId,
            conversationId,
            messageId: message.id,
            proposal: proposalInput,
            viewing:
              proposalInput.kind === 'APPOINTMENT'
                ? options.viewing
                : undefined,
          })
        : null;

      // Files uploaded for this message: all photos -> IMAGE, a video ->
      // VIDEO, a voice note -> VOICE, otherwise FILE
      const claimed = dto.attachmentIds?.length
        ? await this.attachments.claim(
            tx,
            sender.identityId,
            conversationId,
            dto.attachmentIds,
            message.id,
          )
        : [];
      if (claimed.length) {
        const type = messageTypeFor(claimed.map((a) => a.kind));
        if (type !== message.type) {
          await tx.message.update({
            where: { id: message.id },
            data: { type },
          });
          message.type = type;
        }
      }

      let prop: Property | null = sharedProperty;
      if (!prop && message.type === 'PROPERTY') {
        const conv = await tx.conversation.findUnique({
          where: { id: conversationId },
          include: { property: true },
        });
        prop = conv?.property ?? null;
      }

      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      await tx.conversationParticipant.updateMany({
        where: { conversationId, identityId: sender.identityId },
        data: { lastReadAt: new Date() },
      });

      return {
        id: message.id,
        type: message.type,
        content: message.content,
        imageUrl: message.imageUrl,
        propertyId: message.propertyId,
        property: prop ? propertyCard(prop) : undefined,
        location: locationOf(message),
        proposal: proposal ? presentProposal(proposal.proposal) : undefined,
        // The offer this one counters (now COUNTERED): the gateway updates
        // its card on both phones
        countered: proposal?.countered
          ? {
              messageId: proposal.countered.messageId,
              proposal: presentProposal(proposal.countered.proposal),
            }
          : undefined,
        // Broadcast to both sides: each app works out "you" from
        // replyTo.senderIdentityId
        replyTo: replyPreview(replyTo?.id ?? null, replyTo),
        storyReply: await presentStoryReply(
          this.storyMedia,
          { storyMediaType: message.storyMediaType, story },
          new Date(),
        ),
        attachments: claimed.length
          ? await this.attachments.present(claimed)
          : undefined,
        // The app compares senderId with the signed-in account's id
        senderId: sender.userId,
        senderIdentityId: sender.identityId,
        timestamp: formatChatTime(message.createdAt),
        createdAt: message.createdAt,
      };
    });
  }
}
