import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { CompanyRequestsService } from '../../../company/company-requests/company-requests.service';
import { findOwnedIdentity } from '../users/admin-persona.util';

const PROVIDER_SELECT = {
  id: true,
  userId: true,
  companyData: { select: { name: true, services: true } },
  officeData: { select: { name: true, services: true } },
} as const;

function toCompany(identity: {
  id: string;
  userId: string;
  companyData: { name: string; services: string | null } | null;
  officeData: { name: string; services: string | null } | null;
}) {
  const data = identity.companyData ?? identity.officeData;
  return {
    identityId: identity.id,
    userId: identity.userId,
    name: data?.name ?? 'شركة',
    services: data?.services ?? null,
  };
}

@Injectable()
export class AdminRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly companyRequestsService: CompanyRequestsService,
  ) {}

  // The named persona's requests, else the account's first persona's
  async getRequestsForUser(userId: string, identityId?: string) {
    if (identityId) {
      const owned = await findOwnedIdentity(this.prisma, userId, identityId);
      return this.withAdminExtras(
        await this.companyRequestsService.findForIdentityAsAdmin(
          owned.id,
          owned.type,
        ),
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { identities: { take: 1 } },
    });
    if (!user) throw new NotFoundException('المستخدم غير موجود');

    const identity = user.identities[0];
    if (!identity) return [];

    return this.withAdminExtras(
      await this.companyRequestsService.findForIdentityAsAdmin(
        identity.id,
        identity.type,
      ),
    );
  }

  /**
   * What the admin's «الطلبات» tab shows besides the app's request
   * (Figma 5634:106684 / 109931 / 110224): the number of offers, the last
   * update, the company a private request went to and the companies that
   * answered a general one, each with the account to open.
   */
  private async withAdminExtras<T extends { id: string }>(rows: T[]) {
    if (rows.length === 0) return rows;
    const extras = await this.prisma.companyRequest.findMany({
      where: { id: { in: rows.map((r) => r.id) } },
      select: {
        id: true,
        updatedAt: true,
        targetIdentity: { select: PROVIDER_SELECT },
        offers: {
          orderBy: { createdAt: 'asc' },
          select: { status: true, provider: { select: PROVIDER_SELECT } },
        },
      },
    });
    const byId = new Map(extras.map((e) => [e.id, e]));
    return rows.map((row) => {
      const extra = byId.get(row.id);
      return {
        ...row,
        updatedAt: extra?.updatedAt.toISOString() ?? null,
        offersCount: extra?.offers.length ?? 0,
        targetCompany: extra?.targetIdentity
          ? toCompany(extra.targetIdentity)
          : null,
        offerCompanies: (extra?.offers ?? []).map((o) => ({
          ...toCompany(o.provider),
          offerStatus: o.status,
        })),
      };
    });
  }
}
