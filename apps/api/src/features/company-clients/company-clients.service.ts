import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../core/prisma/prisma.service';
import { ClientBook } from './company-clients.book';
import { ClientEntries } from './company-clients.entries';
import { ClientsList } from './company-clients.list';
import { ClientNotes } from './company-clients.notes';
import {
  AddClientDto,
  CandidatesDto,
  ClientNoteDto,
  ListClientsDto,
  UpdateClientDto,
} from './dto/clients.dto';

/**
 * «قائمة العملاء»: a company's private client book (owner, Figma 11057-11191).
 * Only the company persona that owns an entry ever sees or changes it.
 * A client is a persona the company dealt with (sent it a request, had a
 * public request accepted by it, or got an invoice from it) or someone
 * outside the app.
 *
 * This is the controller's entry point; the work lives in four parts:
 *  - ClientBook: shared lookups (the company, entries, rows, activity)
 *    (company-clients.book.ts);
 *  - ClientsList: the list with its cards and the invoice picker
 *    (company-clients.list.ts);
 *  - ClientEntries: adding, a client's page, the row menu, removing, a
 *    request's extras (company-clients.entries.ts);
 *  - ClientNotes: notes (company-clients.notes.ts).
 * Selects, types and pure helpers are in company-clients.view.ts.
 */
@Injectable()
export class CompanyClientsService {
  private readonly book: ClientBook;
  private readonly listing: ClientsList;
  private readonly entries: ClientEntries;
  private readonly notes: ClientNotes;

  constructor(prisma: PrismaService) {
    this.book = new ClientBook(prisma);
    this.listing = new ClientsList(prisma, this.book);
    this.entries = new ClientEntries(prisma, this.book);
    this.notes = new ClientNotes(prisma, this.book);
  }

  companyOf(identityId: string) {
    return this.book.companyOf(identityId);
  }

  /** An outside client of this company with the same phone or email. */
  findExternal(
    identityId: string,
    phone?: string | null,
    email?: string | null,
  ) {
    return this.book.findExternal(identityId, phone, email);
  }

  list(identityId: string, query: ListClientsDto, now = new Date()) {
    return this.listing.list(identityId, query, now);
  }

  candidates(identityId: string, query: CandidatesDto) {
    return this.listing.candidates(identityId, query);
  }

  add(identityId: string, dto: AddClientDto) {
    return this.entries.add(identityId, dto);
  }

  get(identityId: string, id: string) {
    return this.entries.get(identityId, id);
  }

  update(identityId: string, id: string, dto: UpdateClientDto) {
    return this.entries.update(identityId, id, dto);
  }

  remove(identityId: string, id: string) {
    return this.entries.remove(identityId, id);
  }

  requestExtras(identityId: string, id: string, requestId: string) {
    return this.entries.requestExtras(identityId, id, requestId);
  }

  addNote(identityId: string, id: string, dto: ClientNoteDto) {
    return this.notes.addNote(identityId, id, dto);
  }

  updateNote(
    identityId: string,
    id: string,
    noteId: string,
    dto: ClientNoteDto,
  ) {
    return this.notes.updateNote(identityId, id, noteId, dto);
  }

  removeNote(identityId: string, id: string, noteId: string) {
    return this.notes.removeNote(identityId, id, noteId);
  }
}
