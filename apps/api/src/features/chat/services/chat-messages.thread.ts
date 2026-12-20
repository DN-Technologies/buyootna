import { ForbiddenException } from '@nestjs/common';

import type { PrismaService } from 'src/core/prisma/prisma.service';

import { isBlockedEitherWay } from '../../blocks/block.rules';
import type { StoriesMediaService } from '../../stories/stories-media.service';
import type { ChatAttachmentsService } from './chat-attachments.service';
import { ATTACHMENT_SELECT } from './chat-attachments.service';
import {
  type ChatParticipantDisplayService,
  isOtherAvailable,
} from './chat-participant-display.service';
import { presentProposal, PROPOSAL_SELECT } from './chat-proposals.service';
import { receiptOf } from './chat-receipts.service';
import {
  presentRequestContext,
  REQUEST_CONTEXT_SELECT,
} from './chat-request-context';
import { presentStoryReply, STORY_REPLY_SELECT } from './chat-story-reply';
import {
  formatChatTime,
  locationOf,
  type MessageWithReply,
  propertyCard,
  REPLY_SELECT,
  replyPreview,
} from './chat-messages.view';

/** Reading a conversation: the cursor-paginated thread and its context. */
export class MessageThread {
  constructor(
    private readonly prisma: PrismaService,
    private readonly display: ChatParticipantDisplayService,
    private readonly attachments: ChatAttachmentsService,
    private readonly storyMedia: StoriesMediaService,
  ) {}

  async get(
    conversationId: string,
    identityId: string,
    cursor?: string,
    limit = 20,
  ) {
    const isParticipant = await this.prisma.conversationParticipant.findFirst({
      where: { conversationId, identityId },
    });

    if (!isParticipant) {
      throw new ForbiddenException('ليس لديك صلاحية لعرض هذه المحادثة');
    }

    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        property: true,
        request: { select: REQUEST_CONTEXT_SELECT },
        participants: {
          include: {
            identity: {
              include: {
                individualData: true,
                companyData: true,
                officeData: true,
                user: true,
              },
            },
          },
        },
      },
    });

    const messages: MessageWithReply[] = await this.prisma.message.findMany({
      // Not the ones this persona deleted on its side (حذف لدي)
      where: { conversationId, hiddenFor: { none: { identityId } } },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: {
        replyTo: {
          select: {
            ...REPLY_SELECT,
            hiddenFor: { where: { identityId }, select: { identityId: true } },
          },
        },
        attachments: {
          select: ATTACHMENT_SELECT,
          orderBy: { createdAt: 'asc' },
        },
        proposal: { select: PROPOSAL_SELECT },
        story: { select: STORY_REPLY_SELECT },
      },
    });

    let nextCursor: string | undefined = undefined;
    const hasNextPage = messages.length > limit;

    if (hasNextPage) {
      const nextItem = messages.pop();
      nextCursor = nextItem?.id;
    }

    const prop = conversation?.property;
    const otherPart = conversation?.participants.find(
      (p) => p.identityId !== identityId,
    );
    const ident = otherPart?.identity;
    const { name: otherUserName, avatarUrl: otherUserAvatar } =
      await this.display.resolve(otherPart);

    // Ads shared in these messages (other than the chat's own ad)
    const sharedIds = [
      ...new Set(
        messages
          .map((m) => m.propertyId)
          .filter((id): id is string => !!id && id !== prop?.id),
      ),
    ];
    const shared = new Map(
      (sharedIds.length
        ? await this.prisma.property.findMany({
            where: { id: { in: sharedIds } },
          })
        : []
      ).map((p) => [p.id, p]),
    );
    const cardFor = (msg: MessageWithReply) => {
      const p = msg.propertyId
        ? msg.propertyId === prop?.id
          ? prop
          : shared.get(msg.propertyId)
        : msg.type === 'PROPERTY'
          ? prop
          : null;
      return p ? propertyCard(p) : undefined;
    };

    // A block hides the other's stories, here too. Asked only when this page
    // quotes one
    const now = new Date();
    const myUserId = conversation?.participants.find(
      (p) => p.identityId === identityId,
    )?.identity.userId;
    const storiesHidden =
      messages.some((m) => m.storyMediaType) &&
      !!myUserId &&
      !!ident &&
      (await isBlockedEitherWay(this.prisma, myUserId, ident.userId));

    return {
      data: await Promise.all(
        messages.reverse().map(async (msg) => ({
          id: msg.id,
          type: msg.type,
          content: msg.content,
          imageUrl: msg.imageUrl,
          propertyId: msg.propertyId,
          property: cardFor(msg),
          location: locationOf(msg),
          proposal: msg.proposal ? presentProposal(msg.proposal) : undefined,
          replyTo: replyPreview(msg.replyToId, msg.replyTo, identityId),
          storyReply: await presentStoryReply(this.storyMedia, msg, now, {
            hidden: storiesHidden,
          }),
          // Private files: fresh signed links for this participant
          attachments: msg.attachments.length
            ? await this.attachments.present(msg.attachments)
            : undefined,
          isMine: msg.senderIdentityId === identityId,
          timestamp: formatChatTime(msg.createdAt),
          createdAt: msg.createdAt,
        })),
      ),
      meta: {
        nextCursor,
        hasNextPage,
        // ChatService drops it while the archive is off for the account
        isArchived: !!isParticipant.archivedAt,
        // How far the other person has received / read (my ticks)
        otherReceipt: receiptOf(otherPart),
        requestContext: presentRequestContext(conversation?.request),
        propertyContext: prop
          ? {
              id: prop.id,
              type: prop.type,
              category: prop.category,
              imageUrl: prop.images[0] || '@/assets/images/no-image.png',
              price: prop.price,
              area: prop.areaSize ?? undefined,
              location: prop.location,
            }
          : null,
        otherUser:
          ident || otherPart
            ? {
                id: ident?.id || otherPart?.userId || '',
                name: otherUserName,
                avatarUrl: otherUserAvatar,
                // Which profile a tap on them opens
                type: ident?.type ?? null,
                // For "متصل" (ChatService adds isOnline from it)
                lastSeenAt: ident?.lastSeenAt ?? null,
                isAvailable: isOtherAvailable(otherPart),
              }
            : // Their account was deleted: nobody is left to write to
              {
                id: '',
                name: otherUserName,
                avatarUrl: otherUserAvatar,
                type: null,
                lastSeenAt: null,
                isAvailable: false,
              },
      },
    };
  }
}
