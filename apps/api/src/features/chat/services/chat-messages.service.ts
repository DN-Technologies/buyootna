import type { ViewingLink } from './chat-proposals.service';
import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from 'src/core/prisma/prisma.service';

import { StoriesMediaService } from '../../stories/stories-media.service';
import { SendMessageDto } from '../dto/send-message.dto';
import { ChatAttachmentsService } from './chat-attachments.service';
import { MessageSender } from './chat-messages.send';
import { MessageThread } from './chat-messages.thread';
import { formatChatTime } from './chat-messages.view';
import { ChatParticipantDisplayService } from './chat-participant-display.service';
import { ChatProposalsService } from './chat-proposals.service';

export { locationOf, propertyCard, replyPreview } from './chat-messages.view';

/**
 * Messages inside a conversation. A thin entry over its parts:
 *  - MessageThread: the paginated thread (chat-messages.thread.ts);
 *  - MessageSender: sending (chat-messages.send.ts);
 *  - how a message is shown: chat-messages.view.ts;
 * and here, search, «حذف لدي», the read receipt and the participant check.
 */
@Injectable()
export class ChatMessagesService {
  private readonly thread: MessageThread;
  private readonly sender: MessageSender;

  constructor(
    private readonly prisma: PrismaService,
    displayService: ChatParticipantDisplayService,
    attachments: ChatAttachmentsService,
    proposals: ChatProposalsService,
    storyMedia: StoriesMediaService,
  ) {
    this.thread = new MessageThread(
      prisma,
      displayService,
      attachments,
      storyMedia,
    );
    this.sender = new MessageSender(prisma, attachments, proposals, storyMedia);
  }

  getMessages(
    conversationId: string,
    identityId: string,
    cursor?: string,
    limit = 20,
  ) {
    return this.thread.get(conversationId, identityId, cursor, limit);
  }

  sendMessage(
    sender: { userId: string; identityId: string },
    conversationId: string,
    dto: SendMessageDto,
    options?: { viewing?: ViewingLink },
  ) {
    return this.sender.send(sender, conversationId, dto, options);
  }

  /**
   * Search inside one conversation: message text and attachment file
   * names, skipping what this persona deleted. Newest first; the app jumps
   * between the matches.
   */
  async searchMessages(
    identityId: string,
    conversationId: string,
    rawQuery: string,
    page = 1,
    limit = 50,
  ) {
    if (!(await this.isParticipant(identityId, conversationId))) {
      throw new ForbiddenException('ليس لديك صلاحية لعرض هذه المحادثة');
    }
    const q = rawQuery?.trim() ?? '';
    if (!q) return { data: [], meta: { total: 0, page, limit } };

    const contains = { contains: q, mode: 'insensitive' as const };
    const where: Prisma.MessageWhereInput = {
      conversationId,
      hiddenFor: { none: { identityId } },
      OR: [
        { content: contains },
        { attachments: { some: { fileName: contains } } },
      ],
    };
    const [matches, total] = await Promise.all([
      this.prisma.message.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: { id: true, createdAt: true },
      }),
      this.prisma.message.count({ where }),
    ]);
    return { data: matches, meta: { total, page, limit } };
  }

  /** "حذف لدي": hide a message for this persona only. */
  async hideMessage(identityId: string, messageId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
      select: { conversationId: true },
    });
    if (
      !message ||
      !(await this.isParticipant(identityId, message.conversationId))
    ) {
      throw new NotFoundException('الرسالة غير موجودة');
    }
    await this.prisma.messageHidden.upsert({
      where: { messageId_identityId: { messageId, identityId } },
      create: { messageId, identityId },
      update: {},
    });
    return { success: true };
  }

  // Mark conversation messages as read
  async markAsRead(identityId: string, conversationId: string) {
    await this.prisma.conversationParticipant.updateMany({
      where: { conversationId, identityId },
      data: { lastReadAt: new Date() },
    });
    return { success: true };
  }

  async isParticipant(identityId: string, conversationId: string) {
    const participant = await this.prisma.conversationParticipant.findFirst({
      where: { conversationId, identityId },
      select: { id: true },
    });
    return !!participant;
  }

  formatTime(date: Date): string {
    return formatChatTime(date);
  }
}
