import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { CHAT_ARCHIVE_FLAG } from '../../feature-flags/flag-keys';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';

/**
 * «أرشفة»: a chat moved out of one persona's list into its «المؤرشفة». It
 * stays there, silent, until that persona takes it out. The other side is
 * never told.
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

  /** Safe to repeat: archiving again keeps the first date. */
  async archive(userId: string, identityId: string, conversationId: string) {
    if (!(await this.isEnabled(userId))) {
      throw new NotFoundException('الأرشفة غير متاحة حالياً');
    }
    await this.set(identityId, conversationId, new Date());
  }

  /** Works with the flag off too: nothing may get stuck in the archive. */
  async unarchive(identityId: string, conversationId: string) {
    await this.set(identityId, conversationId, null);
  }

  private async set(
    identityId: string,
    conversationId: string,
    archivedAt: Date | null,
  ) {
    const mine = await this.prisma.conversationParticipant.findFirst({
      where: { conversationId, identityId },
      select: { id: true },
    });
    if (!mine) {
      throw new ForbiddenException('ليس لديك صلاحية لعرض هذه المحادثة');
    }
    await this.prisma.conversationParticipant.updateMany({
      where: {
        id: mine.id,
        archivedAt: archivedAt ? null : { not: null },
      },
      data: { archivedAt },
    });
  }
}
