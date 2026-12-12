import { NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../core/prisma/prisma.service';
import type { ClientBook } from './company-clients.book';
import { ClientNoteDto } from './dto/clients.dto';

/** «ملاحظات»: the company's private notes on a client. */
export class ClientNotes {
  constructor(
    private readonly prisma: PrismaService,
    private readonly book: ClientBook,
  ) {}

  async addNote(identityId: string, id: string, dto: ClientNoteDto) {
    await this.book.companyOf(identityId);
    const entry = await this.book.entryOf(identityId, id);
    if (dto.requestId)
      await this.book.assertClientRequest(
        identityId,
        entry.clientIdentityId,
        dto.requestId,
      );
    return this.prisma.companyClientNote.create({
      data: {
        companyClientId: id,
        title: dto.title,
        body: dto.body,
        requestId: dto.requestId ?? null,
      },
    });
  }

  private async noteOf(identityId: string, id: string, noteId: string) {
    await this.book.entryOf(identityId, id);
    const note = await this.prisma.companyClientNote.findFirst({
      where: { id: noteId, companyClientId: id },
    });
    if (!note) throw new NotFoundException('الملاحظة غير موجودة');
    return note;
  }

  async updateNote(
    identityId: string,
    id: string,
    noteId: string,
    dto: ClientNoteDto,
  ) {
    await this.book.companyOf(identityId);
    await this.noteOf(identityId, id, noteId);
    return this.prisma.companyClientNote.update({
      where: { id: noteId },
      data: { title: dto.title, body: dto.body },
    });
  }

  async removeNote(identityId: string, id: string, noteId: string) {
    await this.book.companyOf(identityId);
    await this.noteOf(identityId, id, noteId);
    await this.prisma.companyClientNote.delete({ where: { id: noteId } });
    return { success: true };
  }
}
