import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { IdentityType } from '@prisma/client';

import { PrismaService } from '../../core/prisma/prisma.service';
import { assertApprovedProvider } from '../identities/persona-rules';
import {
  type CreateOfficeServiceDto,
  OFFICE_SERVICE_SPECIALTY,
} from './dto/create-office-service.dto';

// The legacy `services` text is a "،"-separated list (see formatServiceList)
const splitLegacy = (raw: string | null) =>
  (raw ?? '')
    .split(/[,،\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

const view = (row: {
  id: string;
  type: string;
  title: string | null;
  description: string | null;
  createdAt: Date;
}) => ({
  id: row.id,
  type: row.type,
  title: row.title ?? row.type,
  description: row.description ?? '',
  createdAt: row.createdAt.toISOString(),
});

/**
 * An office's services («إضافة خدمة», Figma 4494:142055). Each is a row of
 * the companies' service table (one fixed specialty), and its title is kept
 * in the legacy `services` text, so the profile, search, cards and the
 * dashboard's «خدمات نشطة» read it unchanged.
 */
@Injectable()
export class OfficeServicesService {
  constructor(private readonly prisma: PrismaService) {}

  private async office(identityId: string, identityType: string) {
    if (identityType !== IdentityType.OFFICE) {
      throw new ForbiddenException('إضافة الخدمات متاحة لحسابات المكاتب فقط');
    }
    const identity = await this.prisma.identity.findUnique({
      where: { id: identityId },
      include: { officeData: true },
    });
    if (!identity?.officeData) {
      throw new NotFoundException('الملف الشخصي للمكتب غير موجود');
    }
    return { identity, officeData: identity.officeData };
  }

  async create(
    identityId: string,
    identityType: string,
    dto: CreateOfficeServiceDto,
  ) {
    const { officeData } = await this.office(identityId, identityType);
    // Only an approved office offers services, as it publishes ads
    await assertApprovedProvider(this.prisma, identityId);

    const legacy = splitLegacy(officeData.services);
    const existing = await this.prisma.companyService.findMany({
      where: { identityId },
      select: { title: true },
    });
    const taken = new Set([...legacy, ...existing.map((s) => s.title ?? '')]);
    if (taken.has(dto.title)) {
      throw new BadRequestException('هذه الخدمة مضافة مسبقاً');
    }

    const [created] = await this.prisma.$transaction([
      this.prisma.companyService.create({
        data: {
          identityId,
          specialty: OFFICE_SERVICE_SPECIALTY,
          type: dto.type,
          title: dto.title,
          description: dto.description,
        },
      }),
      this.prisma.officeIdentityData.update({
        where: { identityId },
        data: { services: [...legacy, dto.title].join('، ') },
      }),
    ]);
    return { success: true, service: view(created) };
  }

  async listMine(identityId: string, identityType: string) {
    await this.office(identityId, identityType);
    const rows = await this.prisma.companyService.findMany({
      where: { identityId },
      orderBy: { createdAt: 'desc' },
    });
    return { services: rows.map(view) };
  }
}
