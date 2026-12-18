import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import {
  isBlockedEitherWay,
  notBlockedUserWhere,
} from '../../blocks/block.rules';
import { CompanyClientsService } from '../../company-clients/company-clients.service';
import {
  type Persona,
  PERSONA_SELECT,
  personaName,
  personaPhoto,
} from '../../company-clients/company-clients.view';
import type { ClientPreferenceDto } from './preferences.dto';
import { PreferencesNotifier } from './preferences.notifier';

/**
 * What a business sees of a customer's saved search: the criteria only,
 * never its matches or when it last matched.
 */
export const SHARED_ALERT_SELECT = {
  id: true,
  type: true,
  operationType: true,
  governorateId: true,
  areaId: true,
  categoryId: true,
  price: true,
  rentValue: true,
  areaSize: true,
  rooms: true,
  baths: true,
  floors: true,
  requestYear: true,
  requiredYear: true,
  amenities: true,
  createdAt: true,
} satisfies Prisma.AlertSelect;

/** A customer's searches that are shared: live property alerts only. */
const sharedAlertsWhere = (customerId: string): Prisma.AlertWhereInput => ({
  identityId: customerId,
  type: 'PROPERTIES',
  isActive: true,
});

const PREFERENCE_SELECT = {
  intent: true,
  categories: true,
  governorateIds: true,
  areaIds: true,
  budgetMin: true,
  budgetMax: true,
  bedsMin: true,
  notes: true,
  updatedAt: true,
} satisfies Prisma.ClientPreferenceSelect;

const BUSINESS_TYPES = new Set(['COMPANY', 'OFFICE']);

/** A name and photo to show for a persona. */
const personaView = (p: Persona) => ({
  id: p.id,
  name: personaName(p),
  avatarUrl: personaPhoto(p),
});

/**
 * Business Stories D1 «التفضيلات» (decision 5: opt-in data only).
 *  - A business notes what its own client wants (only it reads that).
 *  - A customer lets one business read their saved searches, live, until
 *    they stop it. Nothing of a customer's alerts reaches a business
 *    without an active share, and none after it stops or after a block.
 * Every query is scoped to the caller, so other people's data is 404.
 */
@Injectable()
export class PreferencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clients: CompanyClientsService,
    private readonly notifier: PreferencesNotifier,
  ) {}

  // ── The business's side ───────────────────────────────────────────────

  /** A client's page: what the business noted, and what the client shared. */
  async forClient(businessId: string, clientId: string) {
    await this.clients.companyOf(businessId);
    const entry = await this.clientOf(businessId, clientId);
    const [recorded, shared] = await Promise.all([
      this.prisma.clientPreference.findUnique({
        where: { clientId },
        select: PREFERENCE_SELECT,
      }),
      entry.clientIdentityId
        ? this.sharedWith(businessId, entry.clientIdentityId)
        : Promise.resolve(null),
    ]);
    return { recorded, shared };
  }

  async record(businessId: string, clientId: string, dto: ClientPreferenceDto) {
    await this.clients.companyOf(businessId);
    await this.clientOf(businessId, clientId);
    const budgetMin = dto.budgetMin ?? null;
    const budgetMax = dto.budgetMax ?? null;
    if (budgetMin !== null && budgetMax !== null && budgetMin > budgetMax) {
      throw new BadRequestException(
        'الحد الأدنى للميزانية أكبر من الحد الأعلى',
      );
    }
    const data = {
      intent: dto.intent ?? null,
      categories: [...new Set(dto.categories ?? [])],
      governorateIds: [...new Set(dto.governorateIds ?? [])],
      areaIds: [...new Set(dto.areaIds ?? [])],
      budgetMin,
      budgetMax,
      bedsMin: dto.bedsMin ?? null,
      notes: dto.notes?.trim() || null,
    };
    return this.prisma.clientPreference.upsert({
      where: { clientId },
      create: { clientId, ...data },
      update: data,
      select: PREFERENCE_SELECT,
    });
  }

  async clear(businessId: string, clientId: string): Promise<void> {
    await this.clients.companyOf(businessId);
    await this.clientOf(businessId, clientId);
    await this.prisma.clientPreference.deleteMany({ where: { clientId } });
  }

  /**
   * The customer's saved searches, only while they share them with this
   * business and neither blocked the other.
   */
  private async sharedWith(businessId: string, customerId: string) {
    const share = await this.prisma.preferenceShare.findFirst({
      where: {
        customerIdentityId: customerId,
        businessIdentityId: businessId,
        revokedAt: null,
      },
      select: {
        sharedAt: true,
        customer: { select: { userId: true } },
        business: { select: { userId: true } },
      },
    });
    if (!share) return null;
    if (
      await isBlockedEitherWay(
        this.prisma,
        share.customer.userId,
        share.business.userId,
      )
    ) {
      return null;
    }
    const alerts = await this.prisma.alert.findMany({
      where: sharedAlertsWhere(customerId),
      select: SHARED_ALERT_SELECT,
      orderBy: { createdAt: 'desc' },
    });
    return { sharedAt: share.sharedAt, alerts };
  }

  /**
   * «شاركوا تفضيلاتهم»: customers sharing with this business now, whether
   * or not they're in its book (owner, 2026-12-18: it sees them first, then
   * adds or ignores). Ignored ones and blocked ones aren't listed.
   */
  async received(businessId: string) {
    const business = await this.clients.companyOf(businessId);
    const rows = await this.prisma.preferenceShare.findMany({
      where: {
        businessIdentityId: businessId,
        revokedAt: null,
        dismissedAt: null,
        customer: { user: notBlockedUserWhere(business.userId) },
      },
      select: { sharedAt: true, customer: { select: PERSONA_SELECT } },
      orderBy: { sharedAt: 'desc' },
    });
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.customer.id);
    const [entries, counts] = await Promise.all([
      this.prisma.companyClient.findMany({
        where: { companyIdentityId: businessId, clientIdentityId: { in: ids } },
        select: { id: true, clientIdentityId: true },
      }),
      this.prisma.alert.groupBy({
        by: ['identityId'],
        where: { identityId: { in: ids }, type: 'PROPERTIES', isActive: true },
        _count: { _all: true },
      }),
    ]);
    const clientOf = new Map(entries.map((e) => [e.clientIdentityId, e.id]));
    const countOf = new Map(counts.map((c) => [c.identityId, c._count._all]));
    return rows.map((r) => ({
      customer: personaView(r.customer),
      sharedAt: r.sharedAt,
      clientId: clientOf.get(r.customer.id) ?? null,
      alertsCount: countOf.get(r.customer.id) ?? 0,
    }));
  }

  /** One customer's shared searches, from the notice or the list. */
  async receivedFrom(businessId: string, customerId: string) {
    await this.clients.companyOf(businessId);
    const customer = await this.prisma.identity.findUnique({
      where: { id: customerId },
      select: PERSONA_SELECT,
    });
    const shared = customer && (await this.sharedWith(businessId, customerId));
    if (!customer || !shared) {
      throw new NotFoundException('لم يعد العميل يشارك تفضيلاته معك');
    }
    const entry = await this.prisma.companyClient.findFirst({
      where: { companyIdentityId: businessId, clientIdentityId: customerId },
      select: { id: true },
    });
    return {
      customer: personaView(customer),
      clientId: entry?.id ?? null,
      ...shared,
    };
  }

  /** «تجاهل»: off the list until the customer shares again. */
  async dismiss(businessId: string, customerId: string, now = new Date()) {
    await this.clients.companyOf(businessId);
    await this.prisma.preferenceShare.updateMany({
      where: {
        customerIdentityId: customerId,
        businessIdentityId: businessId,
        revokedAt: null,
      },
      data: { dismissedAt: now },
    });
  }

  private async clientOf(businessId: string, clientId: string) {
    const entry = await this.prisma.companyClient.findFirst({
      where: { id: clientId, companyIdentityId: businessId },
      select: { id: true, clientIdentityId: true },
    });
    if (!entry) throw new NotFoundException('العميل غير موجود');
    return entry;
  }

  // ── The customer's side ───────────────────────────────────────────────

  /** «مشاركة التفضيلات» in Settings: who the customer shares with now. */
  async shares(customerId: string) {
    await this.customerOf(customerId);
    const rows = await this.prisma.preferenceShare.findMany({
      where: { customerIdentityId: customerId, revokedAt: null },
      select: { sharedAt: true, business: { select: PERSONA_SELECT } },
      orderBy: { sharedAt: 'desc' },
    });
    return rows.map((r) => ({
      business: { ...personaView(r.business), type: r.business.type },
      sharedAt: r.sharedAt,
    }));
  }

  /**
   * The consent sheet: exactly what sharing with this business shows it,
   * and whether it is shared now.
   */
  async shareState(customerId: string, businessId: string) {
    await this.customerOf(customerId);
    await this.businessOf(customerId, businessId);
    const [share, alerts] = await Promise.all([
      this.prisma.preferenceShare.findUnique({
        where: {
          customerIdentityId_businessIdentityId: {
            customerIdentityId: customerId,
            businessIdentityId: businessId,
          },
        },
        select: { revokedAt: true, sharedAt: true },
      }),
      this.prisma.alert.findMany({
        where: sharedAlertsWhere(customerId),
        select: SHARED_ALERT_SELECT,
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const shared = !!share && !share.revokedAt;
    return { shared, sharedAt: shared ? share.sharedAt : null, alerts };
  }

  /**
   * «شارك تفضيلاتي». Needs at least one live saved search; sharing again
   * while shared changes nothing. The business is told (PreferencesNotifier
   * decides how often).
   */
  async share(customerId: string, businessId: string, now = new Date()) {
    const customer = await this.customerOf(customerId);
    const business = await this.businessOf(customerId, businessId);
    const alerts = await this.prisma.alert.count({
      where: sharedAlertsWhere(customerId),
    });
    if (alerts === 0) {
      throw new BadRequestException('لا توجد تنبيهات عقارات مفعلة لمشاركتها');
    }
    const key = {
      customerIdentityId: customerId,
      businessIdentityId: businessId,
    };
    const before = await this.prisma.preferenceShare.findUnique({
      where: { customerIdentityId_businessIdentityId: key },
      select: { sharedAt: true, revokedAt: true },
    });
    if (before && !before.revokedAt) {
      return { shared: true, sharedAt: before.sharedAt };
    }
    const row = await this.prisma.preferenceShare.upsert({
      where: { customerIdentityId_businessIdentityId: key },
      create: { ...key, sharedAt: now },
      update: { sharedAt: now, revokedAt: null, dismissedAt: null },
      select: { sharedAt: true },
    });
    await this.notifier.shared({
      businessIdentityId: businessId,
      businessUserId: business.userId,
      customerIdentityId: customerId,
      customerName: personaName(customer),
      // A share again soon after stopping it doesn't notify twice
      lastSharedAt: before?.sharedAt ?? null,
      now,
    });
    return { shared: true, sharedAt: row.sharedAt };
  }

  /** «إيقاف المشاركة»: from now on the business sees none of it. */
  async revoke(customerId: string, businessId: string, now = new Date()) {
    await this.customerOf(customerId);
    await this.prisma.preferenceShare.updateMany({
      where: {
        customerIdentityId: customerId,
        businessIdentityId: businessId,
        revokedAt: null,
      },
      data: { revokedAt: now },
    });
  }

  /** Only a customer persona shares its searches. */
  private async customerOf(customerId: string) {
    const persona = await this.prisma.identity.findUnique({
      where: { id: customerId },
      select: PERSONA_SELECT,
    });
    if (!persona || persona.type !== 'INDIVIDUAL') {
      throw new NotFoundException();
    }
    return persona;
  }

  /**
   * A company or office of someone else whose account is open, and not
   * blocked either way; anything else reads as not found. Not
   * Identity.isActive: that only marks the persona its owner used last, so
   * an office whose owner last used another persona is still there.
   */
  private async businessOf(customerId: string, businessId: string) {
    const [customer, business] = await Promise.all([
      this.prisma.identity.findUnique({
        where: { id: customerId },
        select: { userId: true },
      }),
      this.prisma.identity.findUnique({
        where: { id: businessId },
        select: {
          id: true,
          type: true,
          userId: true,
          user: { select: { isDisabled: true, isBlocked: true } },
        },
      }),
    ]);
    if (
      !customer ||
      !business ||
      business.user.isDisabled ||
      business.user.isBlocked ||
      !BUSINESS_TYPES.has(business.type) ||
      business.userId === customer.userId ||
      (await isBlockedEitherWay(this.prisma, customer.userId, business.userId))
    ) {
      throw new NotFoundException('الحساب غير موجود');
    }
    return business;
  }
}
