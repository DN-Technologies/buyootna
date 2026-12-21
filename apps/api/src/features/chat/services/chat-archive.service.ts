import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { CHAT_ARCHIVE_FLAG } from '../../feature-flags/flag-keys';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';

/** What a chat is about: a request takes the ad's place. */
const topicOf = (about: {
  propertyId: string | null;
  requestId: string | null;
}) =>
  about.requestId
    ? `request:${about.requestId}`
    : about.propertyId
      ? `property:${about.propertyId}`
      : null;

/**
 * «أرشفة»: a chat moved out of one persona's list into its «المؤرشفة». It
 * stays there, silent, until that persona takes it out, or, archived for one
 * ad only, until a message about another. The other side is never told.
 */
@Injectable()
export class ChatArchiveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
  ) {}

  /** Off for an account: none of its chats counts as archived. */
  isEnabled(userId: string): Promise<boolean> {
    return this.flags.isEnabled(CHAT_ARCHIVE_FLAG, userId);
  }

  /**
   * Safe to repeat: archiving again keeps the first date. `onlyThisAd` ties
   * it to what the chat is about now (see bringBack).
   */
  async archive(
    userId: string,
    identityId: string,
    conversationId: string,
    onlyThisAd = false,
  ) {
    if (!(await this.isEnabled(userId))) {
      throw new NotFoundException('الأرشفة غير متاحة حالياً');
    }
    const mine = await this.mine(identityId, conversationId);
    const archivedTopic = onlyThisAd ? topicOf(mine.conversation) : null;
    if (onlyThisAd && !archivedTopic) {
      throw new BadRequestException('لا يوجد إعلان أو طلب في هذه المحادثة');
    }
    await this.prisma.conversationParticipant.update({
      where: { id: mine.id },
      data: { archivedAt: mine.archivedAt ?? new Date(), archivedTopic },
    });
  }

  /**
   * Works with the flag off too: nothing may get stuck in the archive.
   * Returns whether it was for one ad only, for the app's «تراجع».
   */
  async unarchive(
    identityId: string,
    conversationId: string,
  ): Promise<boolean> {
    const mine = await this.mine(identityId, conversationId);
    await this.prisma.conversationParticipant.update({
      where: { id: mine.id },
      data: { archivedAt: null, archivedTopic: null },
    });
    return !!mine.archivedTopic;
  }

  /**
   * A new message: takes the chat out of the archive of whoever archived it
   * for another ad or request only. The message is about the ad it shares,
   * or what the chat was last opened from. Returns whose chat came back.
   */
  async bringBack(
    conversationId: string,
    senderIdentityId: string,
    sharedPropertyId?: string | null,
  ): Promise<string[]> {
    const archived = await this.prisma.conversationParticipant.findMany({
      where: {
        conversationId,
        identityId: { not: senderIdentityId },
        archivedAt: { not: null },
        archivedTopic: { not: null },
      },
      select: {
        id: true,
        identityId: true,
        archivedTopic: true,
        conversation: { select: { propertyId: true, requestId: true } },
      },
    });
    const back = archived.filter(
      (p) =>
        p.archivedTopic !==
        topicOf(
          sharedPropertyId
            ? { propertyId: sharedPropertyId, requestId: null }
            : p.conversation,
        ),
    );
    if (back.length === 0) return [];
    await this.prisma.conversationParticipant.updateMany({
      where: { id: { in: back.map((p) => p.id) } },
      data: { archivedAt: null, archivedTopic: null },
    });
    return back.map((p) => p.identityId);
  }

  private async mine(identityId: string, conversationId: string) {
    const mine = await this.prisma.conversationParticipant.findFirst({
      where: { conversationId, identityId },
      select: {
        id: true,
        archivedAt: true,
        archivedTopic: true,
        conversation: { select: { propertyId: true, requestId: true } },
      },
    });
    if (!mine) {
      throw new ForbiddenException('ليس لديك صلاحية لعرض هذه المحادثة');
    }
    return mine;
  }
}
