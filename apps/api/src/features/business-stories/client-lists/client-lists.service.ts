import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ClientListKind, Prisma } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { CompanyClientsService } from '../../company-clients/company-clients.service';
import type {
  CreateClientListDto,
  UpdateClientListDto,
} from './dto/client-lists.dto';

/** Enough for any business; keeps the picker short. */
export const MAX_CLIENT_LISTS = 50;

/** The lists a business is offered to start with (owner's brief). */
export const SUGGESTED_LISTS: { kind: ClientListKind; name: string }[] = [
  { kind: 'VIP', name: 'VIP' },
  { kind: 'INVESTORS', name: 'مستثمرون' },
  { kind: 'READY_TO_BUY', name: 'جاهز للشراء' },
  { kind: 'RENTAL', name: 'عملاء الإيجار' },
  { kind: 'NEW_LEADS', name: 'عملاء جدد' },
];

const LIST_SELECT = {
  id: true,
  name: true,
  kind: true,
  color: true,
  createdAt: true,
  _count: { select: { members: true } },
} satisfies Prisma.ClientListSelect;
type ListRow = Prisma.ClientListGetPayload<{ select: typeof LIST_SELECT }>;

export interface ClientListView {
  id: string;
  name: string;
  kind: ClientListKind;
  color: string | null;
  memberCount: number;
  // Only when asked about one client: whether it is in this list
  hasClient?: boolean;
  createdAt: Date;
}

const toView = (row: ListRow, hasClient?: boolean): ClientListView => ({
  id: row.id,
  name: row.name,
  kind: row.kind,
  color: row.color,
  memberCount: row._count.members,
  ...(hasClient === undefined ? {} : { hasClient }),
  createdAt: row.createdAt,
});

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

/**
 * Business Stories A3 «القوائم»: a company's or office's named groups of its
 * own clients. Every query is scoped to the business persona, so another
 * business's lists or clients are never found (404), never "forbidden".
 */
@Injectable()
export class ClientListsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clients: CompanyClientsService,
  ) {}

  async lists(businessId: string, clientId?: string) {
    await this.clients.companyOf(businessId);
    const rows = await this.prisma.clientList.findMany({
      where: { businessIdentityId: businessId },
      select: LIST_SELECT,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    let memberOf: Set<string> | undefined;
    if (clientId) {
      await this.clientOf(businessId, clientId);
      const memberships = await this.prisma.clientListMember.findMany({
        where: { clientId, list: { businessIdentityId: businessId } },
        select: { listId: true },
      });
      memberOf = new Set(memberships.map((m) => m.listId));
    }
    const kinds = new Set(rows.map((r) => r.kind));
    const names = new Set(rows.map((r) => r.name));
    return {
      lists: rows.map((r) => toView(r, memberOf?.has(r.id))),
      // Suggested lists not made yet (by kind or by name)
      suggestions: SUGGESTED_LISTS.filter(
        (s) => !kinds.has(s.kind) && !names.has(s.name),
      ),
    };
  }

  async create(
    businessId: string,
    dto: CreateClientListDto,
  ): Promise<ClientListView> {
    await this.clients.companyOf(businessId);
    const count = await this.prisma.clientList.count({
      where: { businessIdentityId: businessId },
    });
    if (count >= MAX_CLIENT_LISTS) {
      throw new BadRequestException(
        `يمكنك إنشاء ${MAX_CLIENT_LISTS} قائمة على الأكثر`,
      );
    }
    try {
      const row = await this.prisma.clientList.create({
        data: {
          businessIdentityId: businessId,
          name: dto.name,
          kind: dto.kind ?? 'CUSTOM',
          color: dto.color ?? null,
        },
        select: LIST_SELECT,
      });
      return toView(row);
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new ConflictException('يوجد قائمة بهذا الاسم');
      }
      throw e;
    }
  }

  async update(
    businessId: string,
    id: string,
    dto: UpdateClientListDto,
  ): Promise<ClientListView> {
    await this.listOf(businessId, id);
    try {
      const row = await this.prisma.clientList.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.color !== undefined ? { color: dto.color } : {}),
        },
        select: LIST_SELECT,
      });
      return toView(row);
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new ConflictException('يوجد قائمة بهذا الاسم');
      }
      throw e;
    }
  }

  /** Deletes the list only; its clients stay in the book. */
  async remove(businessId: string, id: string): Promise<void> {
    await this.listOf(businessId, id);
    await this.prisma.clientList.delete({ where: { id } });
  }

  /** Adds clients of this business's book; ones already in it are kept. */
  async addMembers(
    businessId: string,
    id: string,
    clientIds: string[],
  ): Promise<ClientListView> {
    await this.listOf(businessId, id);
    const ids = [...new Set(clientIds)];
    const own = await this.prisma.companyClient.count({
      where: { id: { in: ids }, companyIdentityId: businessId },
    });
    if (own !== ids.length) {
      throw new NotFoundException('العميل غير موجود في قائمة العملاء');
    }
    await this.prisma.clientListMember.createMany({
      data: ids.map((clientId) => ({ listId: id, clientId })),
      skipDuplicates: true,
    });
    return this.view(id);
  }

  async removeMembers(
    businessId: string,
    id: string,
    clientIds: string[],
  ): Promise<ClientListView> {
    await this.listOf(businessId, id);
    await this.prisma.clientListMember.deleteMany({
      where: { listId: id, clientId: { in: clientIds } },
    });
    return this.view(id);
  }

  private async view(id: string): Promise<ClientListView> {
    const row = await this.prisma.clientList.findUniqueOrThrow({
      where: { id },
      select: LIST_SELECT,
    });
    return toView(row);
  }

  private async listOf(businessId: string, id: string) {
    await this.clients.companyOf(businessId);
    const list = await this.prisma.clientList.findFirst({
      where: { id, businessIdentityId: businessId },
      select: { id: true },
    });
    if (!list) throw new NotFoundException('القائمة غير موجودة');
    return list;
  }

  private async clientOf(businessId: string, clientId: string) {
    const client = await this.prisma.companyClient.findFirst({
      where: { id: clientId, companyIdentityId: businessId },
      select: { id: true },
    });
    if (!client) throw new NotFoundException('العميل غير موجود');
    return client;
  }
}
