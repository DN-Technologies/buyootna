import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CompanyClientStatus, Prisma, RequestStatus } from '@prisma/client';
import { PrismaService } from '../../core/prisma/prisma.service';
import { realPhoto } from '../../core/utils/avatar';
import { notBlockedUserWhere } from '../blocks/block.rules';
import { contactPhoneOf } from '../identities/utils/contact-phone.util';
import {
  INVOICE_INCLUDE,
  toInvoiceView,
} from '../service-invoices/service-invoice.view';
import { assertClientContact } from './dto/client-contact';
import {
  AddClientDto,
  CandidatesDto,
  ClientNoteDto,
  ListClientsDto,
  UpdateClientDto,
} from './dto/clients.dto';

// Enough for any company's book; the list is sorted and searched here
const MAX_CLIENTS = 2000;

// What a persona shows: its name, photo and contact
const PERSONA_SELECT = {
  id: true,
  type: true,
  useAccountPhone: true,
  contactPhone: true,
  individualData: { select: { name: true, avatarUrl: true } },
  companyData: { select: { name: true, logoUrl: true } },
  officeData: { select: { name: true, logoUrl: true } },
  user: {
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      isDisabled: true,
      isBlocked: true,
    },
  },
} satisfies Prisma.IdentitySelect;
type Persona = Prisma.IdentityGetPayload<{ select: typeof PERSONA_SELECT }>;

function personaName(p: Persona): string {
  return (
    p.individualData?.name ||
    p.companyData?.name ||
    p.officeData?.name ||
    p.user.name ||
    'عميل'
  );
}
function personaPhoto(p: Persona): string | null {
  return (
    realPhoto(
      p.individualData?.avatarUrl ??
        p.companyData?.logoUrl ??
        p.officeData?.logoUrl,
    ) ?? null
  );
}

/** «لديهم طلبات نشطة»: waiting, answered, or accepted and not finished. */
const isActiveRequest = (r: {
  status: RequestStatus;
  completedAt: Date | null;
}) =>
  r.status === RequestStatus.PENDING ||
  r.status === RequestStatus.RESPONDED ||
  (r.status === RequestStatus.ACCEPTED && !r.completedAt);

/** The first day of this month in Kuwait (UTC+3), as a moment. */
function kuwaitMonthStart(now: Date): Date {
  const k = new Date(now.getTime() + 3 * 3_600_000);
  return new Date(
    Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), 1) - 3 * 3_600_000,
  );
}

const CLIENT_REQUEST_SELECT = {
  id: true,
  title: true,
  category: true,
  location: true,
  priceRange: true,
  status: true,
  completedAt: true,
  createdAt: true,
  // «3 مرفقات» on the card
  images: true,
  // This company's answer (a request it answered reads «تم الرد»)
  offers: { select: { status: true, providerIdentityId: true } },
} satisfies Prisma.CompanyRequestSelect;
type ClientRequestRow = Prisma.CompanyRequestGetPayload<{
  select: typeof CLIENT_REQUEST_SELECT;
}>;

type Activity = {
  requests: {
    status: RequestStatus;
    completedAt: Date | null;
    createdAt: Date;
  }[];
  invoices: { total: number; createdAt: Date }[];
};

/**
 * «قائمة العملاء»: a company's private client book (owner, Figma 11057-11191).
 * Only the company persona that owns an entry ever sees or changes it.
 * A client is a persona the company dealt with (sent it a request, had a
 * public request accepted by it, or got an invoice from it) or someone
 * outside the app.
 */
@Injectable()
export class CompanyClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async companyOf(identityId: string) {
    const identity = await this.prisma.identity.findUnique({
      where: { id: identityId },
      select: { id: true, type: true, userId: true },
    });
    if (!identity || identity.type !== 'COMPANY') {
      throw new NotFoundException('الملف الشخصي للشركة غير موجود');
    }
    return identity;
  }

  /** This company's requests from these personas (sent to it, or accepted by it). */
  private requestsWith(companyId: string, clientIds: string[]) {
    return this.prisma.companyRequest.findMany({
      where: {
        clientIdentityId: { in: clientIds },
        OR: [
          { targetIdentityId: companyId },
          { acceptedByIdentityId: companyId },
        ],
      },
      select: {
        id: true,
        clientIdentityId: true,
        status: true,
        completedAt: true,
        createdAt: true,
      },
    });
  }

  /** Requests and (not cancelled) invoices per client entry. */
  private async activity(
    companyId: string,
    entries: { id: string; clientIdentityId: string | null }[],
  ): Promise<Map<string, Activity>> {
    const personaIds = entries.flatMap((e) =>
      e.clientIdentityId ? [e.clientIdentityId] : [],
    );
    const [requests, invoices] = await Promise.all([
      personaIds.length
        ? this.requestsWith(companyId, personaIds)
        : Promise.resolve([]),
      this.prisma.companyInvoice.findMany({
        where: {
          identityId: companyId,
          cancelledAt: null,
          OR: [
            { companyClientId: { in: entries.map((e) => e.id) } },
            ...(personaIds.length
              ? [{ clientIdentityId: { in: personaIds } }]
              : []),
          ],
        },
        select: {
          total: true,
          createdAt: true,
          companyClientId: true,
          clientIdentityId: true,
        },
      }),
    ]);
    const byPersona = new Map(entries.map((e) => [e.clientIdentityId, e.id]));
    const out = new Map<string, Activity>(
      entries.map((e) => [e.id, { requests: [], invoices: [] }]),
    );
    for (const r of requests) {
      const id = byPersona.get(r.clientIdentityId);
      if (id) out.get(id)!.requests.push(r);
    }
    for (const inv of invoices) {
      const id =
        (inv.companyClientId &&
          out.has(inv.companyClientId) &&
          inv.companyClientId) ||
        (inv.clientIdentityId
          ? byPersona.get(inv.clientIdentityId)
          : undefined);
      if (id) out.get(id)!.invoices.push(inv);
    }
    return out;
  }

  private row(
    entry: Prisma.CompanyClientGetPayload<{
      include: { clientIdentity: { select: typeof PERSONA_SELECT } };
    }>,
    act: Activity,
  ) {
    const p = entry.clientIdentity;
    const dates = [
      entry.createdAt,
      ...act.requests.map((r) => r.createdAt),
      ...act.invoices.map((i) => i.createdAt),
    ];
    return {
      id: entry.id,
      clientIdentityId: entry.clientIdentityId,
      isExternal: !entry.clientIdentityId,
      name: p ? personaName(p) : entry.name,
      internalName: entry.internalName,
      color: entry.color,
      status: entry.status,
      pinned: !!entry.pinnedAt,
      avatarUrl: p ? personaPhoto(p) : null,
      phone: p ? contactPhoneOf(p, p.user) : entry.phone,
      email: p ? p.user.email : entry.email,
      requestsCount: act.requests.length,
      activeRequests: act.requests.filter(isActiveRequest).length,
      completedRequests: act.requests.filter((r) => !!r.completedAt).length,
      invoicesCount: act.invoices.length,
      invoicesTotal: act.invoices.reduce((sum, i) => sum + i.total, 0),
      lastDealtAt: new Date(Math.max(...dates.map((d) => d.getTime()))),
      createdAt: entry.createdAt,
      pinnedAt: entry.pinnedAt,
    };
  }
  private async rows(
    companyId: string,
    where: Prisma.CompanyClientWhereInput = {},
  ) {
    const entries = await this.prisma.companyClient.findMany({
      where: { companyIdentityId: companyId, ...where },
      include: { clientIdentity: { select: PERSONA_SELECT } },
      take: MAX_CLIENTS,
    });
    const act = await this.activity(companyId, entries);
    return entries.map((e) => this.row(e, act.get(e.id)!));
  }

  /** The list with its four cards (frames 11168-31629, 11168-31723). */
  async list(identityId: string, query: ListClientsDto, now = new Date()) {
    await this.companyOf(identityId);
    const all = await this.rows(identityId);
    const monthStart = kuwaitMonthStart(now);
    const stats = {
      total: all.length,
      newThisMonth: all.filter((r) => r.createdAt >= monthStart).length,
      withActiveRequests: all.filter((r) => r.activeRequests > 0).length,
      external: all.filter((r) => r.isExternal).length,
    };

    const q = query.search?.trim().toLowerCase();
    const status: Partial<Record<string, CompanyClientStatus>> = {
      active: CompanyClientStatus.ACTIVE,
      external: CompanyClientStatus.EXTERNAL,
      featured: CompanyClientStatus.FEATURED,
    };
    const wanted = status[query.filter ?? 'all'];
    const items = all
      .filter((r) => !wanted || r.status === wanted)
      .filter(
        (r) =>
          !q ||
          [r.name, r.internalName, r.phone, r.email].some((v) =>
            v?.toLowerCase().includes(q),
          ),
      )
      .sort((a, b) => {
        // Pinned first (latest pin on top)
        if (a.pinnedAt || b.pinnedAt) {
          if (!a.pinnedAt) return 1;
          if (!b.pinnedAt) return -1;
          return b.pinnedAt.getTime() - a.pinnedAt.getTime();
        }
        if (query.sort === 'newest')
          return b.createdAt.getTime() - a.createdAt.getTime();
        if (query.sort === 'oldest')
          return a.createdAt.getTime() - b.createdAt.getTime();
        return b.lastDealtAt.getTime() - a.lastDealtAt.getTime();
      });
    return { stats, items };
  }

  /** Personas the company dealt with: requests to it / accepted by it, and its invoices. */
  private async dealtWith(companyId: string) {
    const [requests, invoices] = await Promise.all([
      this.prisma.companyRequest.findMany({
        where: {
          OR: [
            { targetIdentityId: companyId },
            { acceptedByIdentityId: companyId },
          ],
        },
        select: { clientIdentityId: true },
      }),
      this.prisma.companyInvoice.findMany({
        where: { identityId: companyId, clientIdentityId: { not: null } },
        select: { clientIdentityId: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const withRequest = new Set(requests.map((r) => r.clientIdentityId));
    const lastInvoice = new Map<string, Date>();
    for (const i of invoices) {
      if (!lastInvoice.has(i.clientIdentityId!))
        lastInvoice.set(i.clientIdentityId!, i.createdAt);
    }
    return { withRequest, lastInvoice };
  }

  /**
   * The «اصدار فاتورة» picker (frames 11059-14230, 11057-13426): the list,
   * plus personas the company dealt with that aren't in it yet («+»).
   */
  async candidates(identityId: string, query: CandidatesDto) {
    const company = await this.companyOf(identityId);
    const [listed, dealt] = await Promise.all([
      this.rows(identityId),
      this.dealtWith(identityId),
    ]);
    const inList = new Set(
      listed.flatMap((r) => (r.clientIdentityId ? [r.clientIdentityId] : [])),
    );
    const others = [
      ...new Set([...dealt.withRequest, ...dealt.lastInvoice.keys()]),
    ].filter((id) => !inList.has(id) && id !== identityId);
    const personas = others.length
      ? await this.prisma.identity.findMany({
          where: {
            id: { in: others },
            user: {
              isDisabled: false,
              isBlocked: false,
              ...notBlockedUserWhere(company.userId),
            },
          },
          select: PERSONA_SELECT,
        })
      : [];
    // Their requests and invoices, as on a list row («2 فاتورة · 3 طلبات»)
    const act = await this.activity(
      identityId,
      personas.map((p) => ({ id: p.id, clientIdentityId: p.id })),
    );

    const items = [
      ...listed.map((r) => ({
        clientId: r.id,
        identityId: r.clientIdentityId,
        name: r.name,
        internalName: r.internalName,
        avatarUrl: r.avatarUrl,
        phone: r.phone,
        email: r.email,
        isExternal: r.isExternal,
        inList: true,
        hasRequest: r.requestsCount > 0,
        requestsCount: r.requestsCount,
        invoicesCount: r.invoicesCount,
        lastDealtAt: r.lastDealtAt,
        lastInvoiceAt: r.clientIdentityId
          ? (dealt.lastInvoice.get(r.clientIdentityId) ?? null)
          : null,
      })),
      ...personas.map((p) => {
        const a = act.get(p.id) ?? { requests: [], invoices: [] };
        const dates = [...a.requests, ...a.invoices].map((x) =>
          x.createdAt.getTime(),
        );
        return {
          clientId: null,
          identityId: p.id,
          name: personaName(p),
          internalName: null,
          avatarUrl: personaPhoto(p),
          phone: contactPhoneOf(p, p.user),
          email: p.user.email,
          isExternal: false,
          inList: false,
          hasRequest: dealt.withRequest.has(p.id),
          requestsCount: a.requests.length,
          invoicesCount: a.invoices.length,
          lastDealtAt: dates.length ? new Date(Math.max(...dates)) : null,
          lastInvoiceAt: dealt.lastInvoice.get(p.id) ?? null,
        };
      }),
    ];
    const q = query.search?.trim().toLowerCase();
    return items.filter(
      (c) =>
        !q ||
        [c.name, c.internalName, c.phone, c.email].some((v) =>
          v?.toLowerCase().includes(q),
        ),
    );
  }

  /** «+» on a persona it dealt with, or «اضافة عميل خارجي». */
  async add(identityId: string, dto: AddClientDto) {
    const company = await this.companyOf(identityId);
    if (dto.identityId) {
      if (dto.identityId === identityId)
        throw new BadRequestException('لا يمكن إضافة شركتك كعميل');
      const dealt = await this.dealtWith(identityId);
      if (
        !dealt.withRequest.has(dto.identityId) &&
        !dealt.lastInvoice.has(dto.identityId)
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
        return this.detailRow(identityId, entry.id);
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
    const existing = await this.findExternal(identityId, dto.phone, dto.email);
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
    return this.detailRow(identityId, entry.id);
  }

  /** An outside client of this company with the same phone or email. */
  findExternal(
    identityId: string,
    phone?: string | null,
    email?: string | null,
  ) {
    if (!phone && !email) return Promise.resolve(null);
    return this.prisma.companyClient.findFirst({
      where: {
        companyIdentityId: identityId,
        clientIdentityId: null,
        OR: [...(phone ? [{ phone }] : []), ...(email ? [{ email }] : [])],
      },
    });
  }

  private async entryOf(identityId: string, id: string) {
    const entry = await this.prisma.companyClient.findFirst({
      where: { id, companyIdentityId: identityId },
    });
    // Another company's client reads as not found
    if (!entry) throw new NotFoundException('العميل غير موجود');
    return entry;
  }

  private async detailRow(identityId: string, id: string) {
    const [row] = await this.rows(identityId, { id });
    if (!row) throw new NotFoundException('العميل غير موجود');
    return row;
  }

  private clientRequests(identityId: string, clientIdentityId: string) {
    return this.prisma.companyRequest.findMany({
      where: {
        clientIdentityId,
        OR: [
          { targetIdentityId: identityId },
          { acceptedByIdentityId: identityId },
        ],
      },
      select: CLIENT_REQUEST_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  /** The client's page (frame 11068-151247): details, requests, invoices, notes. */
  async get(identityId: string, id: string) {
    await this.companyOf(identityId);
    const entry = await this.entryOf(identityId, id);
    const row = await this.detailRow(identityId, id);
    const [requests, invoices, notes] = await Promise.all([
      entry.clientIdentityId
        ? this.clientRequests(identityId, entry.clientIdentityId)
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
    await this.companyOf(identityId);
    await this.entryOf(identityId, id);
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
    return this.detailRow(identityId, id);
  }

  /** «الحذف من قائمة العملاء»: the entry and its notes; invoices and requests stay. */
  async remove(identityId: string, id: string) {
    await this.companyOf(identityId);
    await this.entryOf(identityId, id);
    await this.prisma.companyClient.delete({ where: { id } });
    return { success: true };
  }

  /** A request of this client with this company, for a note to be about. */
  private async assertClientRequest(
    identityId: string,
    clientIdentityId: string | null,
    requestId: string,
  ) {
    const request = clientIdentityId
      ? await this.prisma.companyRequest.findFirst({
          where: {
            id: requestId,
            clientIdentityId,
            OR: [
              { targetIdentityId: identityId },
              { acceptedByIdentityId: identityId },
            ],
          },
          select: { id: true },
        })
      : null;
    if (!request) throw new BadRequestException('الطلب غير صالح لهذا العميل');
  }

  async addNote(identityId: string, id: string, dto: ClientNoteDto) {
    await this.companyOf(identityId);
    const entry = await this.entryOf(identityId, id);
    if (dto.requestId)
      await this.assertClientRequest(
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
    await this.entryOf(identityId, id);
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
    await this.companyOf(identityId);
    await this.noteOf(identityId, id, noteId);
    return this.prisma.companyClientNote.update({
      where: { id: noteId },
      data: { title: dto.title, body: dto.body },
    });
  }

  async removeNote(identityId: string, id: string, noteId: string) {
    await this.companyOf(identityId);
    await this.noteOf(identityId, id, noteId);
    await this.prisma.companyClientNote.delete({ where: { id: noteId } });
    return { success: true };
  }

  /**
   * A request opened from the client's page (frame 11124-242330): its
   * invoices (count, value) and the company's notes on it. The request's
   * details and actions come from the company requests endpoints.
   */
  async requestExtras(identityId: string, id: string, requestId: string) {
    await this.companyOf(identityId);
    const entry = await this.entryOf(identityId, id);
    await this.assertClientRequest(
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
