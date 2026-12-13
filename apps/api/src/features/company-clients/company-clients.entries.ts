import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { CompanyClientStatus, Prisma } from '@prisma/client';

import { PrismaService } from '../../core/prisma/prisma.service';
import { notBlockedUserWhere } from '../blocks/block.rules';
import {
  INVOICE_INCLUDE,
  toInvoiceView,
} from '../service-invoices/service-invoice.view';
import type { ClientBook } from './company-clients.book';
import {
  type ClientRequestRow,
  PERSONA_SELECT,
  personaName,
} from './company-clients.view';
import { assertClientContact } from './dto/client-contact';
import { AddClientDto, UpdateClientDto } from './dto/clients.dto';

/** One client: adding, its page, the row menu, removing, a request's extras. */
export class ClientEntries {
  constructor(
    private readonly prisma: PrismaService,
    private readonly book: ClientBook,
  ) {}

  /** «+» on a persona it dealt with, or «اضافة عميل خارجي». */
  async add(identityId: string, dto: AddClientDto) {
    const company = await this.book.companyOf(identityId);
    if (dto.identityId) {
      if (dto.identityId === identityId)
        throw new BadRequestException('لا يمكن إضافة شركتك كعميل');
      const dealt = await this.book.dealtWith(identityId);
      if (
        !dealt.withRequest.has(dto.identityId) &&
        !dealt.lastInvoice.has(dto.identityId) &&
        // A lead of its own (Business Stories C4) counts too
        !(await this.book.hasLead(identityId, dto.identityId))
      ) {
        throw new BadRequestException(
          'يمكن إضافة العملاء الذين تعاملت معهم فقط',
        );
      }
      const persona = await this.prisma.identity.findFirst({
        where: {
          id: dto.identityId,
          user: notBlockedUserWhere(company.userId),
        },
        select: PERSONA_SELECT,
      });
      if (!persona) throw new NotFoundException('العميل غير موجود');
      try {
        const entry = await this.prisma.companyClient.create({
          data: {
            companyIdentityId: identityId,
            clientIdentityId: persona.id,
            name: personaName(persona),
          },
        });
        return this.book.detailRow(identityId, entry.id);
      } catch (e) {
        if (
          e instanceof Prisma.PrismaClientKnownRequestError &&
          e.code === 'P2002'
        ) {
          throw new ConflictException('العميل موجود في قائمة عملائك');
        }
        throw e;
      }
    }

    assertClientContact(dto.phone, dto.email);
    const existing = await this.book.findExternal(
      identityId,
      dto.phone,
      dto.email,
    );
    if (existing) throw new ConflictException('العميل موجود في قائمة عملائك');
    const entry = await this.prisma.companyClient.create({
      data: {
        companyIdentityId: identityId,
        name: dto.name!,
        phone: dto.phone ?? null,
        email: dto.email ?? null,
        status: CompanyClientStatus.EXTERNAL,
      },
    });
    return this.book.detailRow(identityId, entry.id);
  }

  /** The client's page (frame 11068-151247): details, requests, invoices, notes. */
  async get(identityId: string, id: string) {
    await this.book.companyOf(identityId);
    const entry = await this.book.entryOf(identityId, id);
    const row = await this.book.detailRow(identityId, id);
    const [requests, invoices, notes] = await Promise.all([
      entry.clientIdentityId
        ? this.book.clientRequests(identityId, entry.clientIdentityId)
        : Promise.resolve([] as ClientRequestRow[]),
      this.prisma.companyInvoice.findMany({
        where: {
          identityId,
          OR: [
            { companyClientId: id },
            ...(entry.clientIdentityId
              ? [{ clientIdentityId: entry.clientIdentityId }]
              : []),
          ],
        },
        include: INVOICE_INCLUDE,
        orderBy: { issueDate: 'desc' },
      }),
      this.prisma.companyClientNote.findMany({
        where: { companyClientId: id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return {
      ...row,
      requests: requests.map(({ offers, images, ...r }) => ({
        ...r,
        attachmentsCount: images.length,
        myOfferStatus:
          offers.find((o) => o.providerIdentityId === identityId)?.status ??
          null,
      })),
      invoices: invoices.map(toInvoiceView),
      notes,
    };
  }

  /** The row menu: internal name + colour, status, pin. */
  async update(identityId: string, id: string, dto: UpdateClientDto) {
    await this.book.companyOf(identityId);
    await this.book.entryOf(identityId, id);
    await this.prisma.companyClient.update({
      where: { id },
      data: {
        ...(dto.internalName !== undefined
          ? { internalName: dto.internalName || null }
          : {}),
        ...(dto.color !== undefined ? { color: dto.color } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.pinned !== undefined
          ? { pinnedAt: dto.pinned ? new Date() : null }
          : {}),
      },
    });
    return this.book.detailRow(identityId, id);
  }

  /** «الحذف من قائمة العملاء»: the entry and its notes; invoices and requests stay. */
  async remove(identityId: string, id: string) {
    await this.book.companyOf(identityId);
    await this.book.entryOf(identityId, id);
    await this.prisma.companyClient.delete({ where: { id } });
    return { success: true };
  }

  /**
   * A request opened from the client's page (frame 11124-242330): its
   * invoices (count, value) and the company's notes on it. The request's
   * details and actions come from the company requests endpoints.
   */
  async requestExtras(identityId: string, id: string, requestId: string) {
    await this.book.companyOf(identityId);
    const entry = await this.book.entryOf(identityId, id);
    await this.book.assertClientRequest(
      identityId,
      entry.clientIdentityId,
      requestId,
    );
    const [invoices, notes] = await Promise.all([
      this.prisma.companyInvoice.findMany({
        where: { identityId, requestId },
        include: INVOICE_INCLUDE,
        orderBy: { issueDate: 'desc' },
      }),
      this.prisma.companyClientNote.findMany({
        where: { companyClientId: id, requestId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const live = invoices.filter((i) => !i.cancelledAt);
    return {
      invoicesCount: live.length,
      invoicesTotal: live.reduce((sum, i) => sum + i.total, 0),
      invoices: invoices.map(toInvoiceView),
      notes,
    };
  }
}
