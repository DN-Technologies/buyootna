import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { IdentityType, Prisma, VerificationStatus } from '@prisma/client';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { OPEN_STATUSES } from './verification.types';

// The licence on the company/office itself (set when a request is approved)
const LICENCE_SELECT = {
  isVerified: true,
  licenseNumber: true,
  licenseActivity: true,
  licenseExpiry: true,
  licenseExpiresAt: true,
  licenseFileUrl: true,
} as const;

/** The signed-in user's company or office, as «طلب التوثيق» sees it. */
export type VerificationProvider = Awaited<
  ReturnType<VerificationRepository['providerOf']>
>;

type ProviderUpdate = Prisma.CompanyIdentityDataUpdateInput &
  Prisma.OfficeIdentityDataUpdateInput;

/**
 * The reads and writes «طلب التوثيق» shares between the owner's side, the
 * renewal and the admin's review: the company/office behind a request (an
 * office is verified like a company, in its own table) and its requests.
 */
@Injectable()
export class VerificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * The user's company or office: its badge, its licence and its registered
   * specialty (an office has none: it names النشاط).
   */
  async providerOf(userId: string, identityId: string) {
    const identity = await this.prisma.identity.findFirst({
      where: { id: identityId, userId },
      include: {
        companyData: { select: { ...LICENCE_SELECT, specialty: true } },
        officeData: { select: LICENCE_SELECT },
      },
    });
    if (!identity) throw new NotFoundException('الحساب غير موجود');
    if (identity.type === IdentityType.COMPANY && identity.companyData) {
      return identity.companyData;
    }
    if (identity.type === IdentityType.OFFICE && identity.officeData) {
      return { ...identity.officeData, specialty: null as string | null };
    }
    throw new BadRequestException('طلب التوثيق متاح للشركات والمكاتب فقط');
  }

  /** Writes to the company's or the office's own table, by its type. */
  async updateProvider(
    identityId: string,
    data: ProviderUpdate,
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    const identity = await tx.identity.findUnique({
      where: { id: identityId },
      select: { type: true },
    });
    if (identity?.type === IdentityType.OFFICE) {
      await tx.officeIdentityData.update({ where: { identityId }, data });
    } else {
      await tx.companyIdentityData.update({ where: { identityId }, data });
    }
  }

  /** The latest request, whatever its status (null: never sent one). */
  latest(identityId: string) {
    return this.prisma.companyVerificationRequest.findFirst({
      where: { identityId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** The open request (or the one in `status`), if any. */
  openRequest(identityId: string, status?: VerificationStatus) {
    return this.prisma.companyVerificationRequest.findFirst({
      where: { identityId, status: status ?? { in: OPEN_STATUSES } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
