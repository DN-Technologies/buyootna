import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { IdentityType, type Prisma } from '@prisma/client';

import { assertCleanContent } from '../../core/content-filter/content-filter';
import { PrismaService } from '../../core/prisma/prisma.service';
import { assertApprovedProvider, lockKeys } from '../identities/persona-rules';
import {
  type CreateOfficeServiceDto,
  OFFICE_SERVICE_SPECIALTY,
} from './dto/create-office-service.dto';
import type { UpdateOfficeServiceDto } from './dto/update-office-service.dto';

// The legacy `services` text is a "،"-separated list (see formatServiceList)
const splitLegacy = (raw: string | null) =>
  (raw ?? '')
    .split(/[,،\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

type Named = { type: string; title: string | null };
const nameOf = (row: Named) => row.title ?? row.type;

/**
 * The legacy text after a change: the parts typed by hand stay (neither the
 * rows before nor after it own them), then the visible rows' names.
 */
export function officeServicesText(
  current: string | null,
  before: Named[],
  after: (Named & { isHidden: boolean })[],
): string | null {
  // A name with a comma is several parts of the text
  const owned = new Set(
    [...before, ...after].flatMap((row) => splitLegacy(nameOf(row))),
  );
  const typed = splitLegacy(current).filter((part) => !owned.has(part));
  const visible = after.filter((row) => !row.isHidden).map(nameOf);
  return [...new Set([...typed, ...visible])].join('، ') || null;
}

const view = (row: {
  id: string;
  type: string;
  title: string | null;
  description: string | null;
  isHidden: boolean;
  createdAt: Date;
}) => ({
  id: row.id,
  type: row.type,
  title: row.title ?? row.type,
  description: row.description ?? '',
  isHidden: row.isHidden,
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
    assertCleanContent(dto.title);
    assertCleanContent(dto.description);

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

  /** «تعديل الخدمة», or its switch: only what is sent changes. */
  async update(
    identityId: string,
    identityType: string,
    serviceId: string,
    dto: UpdateOfficeServiceDto,
  ) {
    await this.office(identityId, identityType);
    assertCleanContent(dto.title);
    assertCleanContent(dto.description);

    return this.change(identityId, async (tx, rows, text) => {
      const row = rows.find((r) => r.id === serviceId);
      if (!row) throw new NotFoundException('الخدمة غير موجودة');
      const { title } = dto;
      if (title && title !== nameOf(row)) {
        const own = new Set(splitLegacy(nameOf(row)));
        const taken =
          rows.some((r) => r.id !== serviceId && nameOf(r) === title) ||
          splitLegacy(text).some((part) => part === title && !own.has(part));
        if (taken) throw new BadRequestException('هذه الخدمة مضافة مسبقاً');
      }
      await tx.companyService.update({
        where: { id: serviceId },
        data: {
          title: dto.title,
          description: dto.description,
          isHidden: dto.isHidden,
        },
      });
    });
  }

  /** «اخفاء جميع الخدمات», or all shown again. */
  async setAllHidden(
    identityId: string,
    identityType: string,
    isHidden: boolean,
  ) {
    await this.office(identityId, identityType);
    return this.change(identityId, async (tx) => {
      await tx.companyService.updateMany({
        where: { identityId },
        data: { isHidden },
      });
    });
  }

  /** «حذف الخدمة». */
  async remove(identityId: string, identityType: string, serviceId: string) {
    await this.office(identityId, identityType);
    return this.change(identityId, async (tx) => {
      const { count } = await tx.companyService.deleteMany({
        where: { id: serviceId, identityId },
      });
      if (count === 0) throw new NotFoundException('الخدمة غير موجودة');
    });
  }

  /** «حذف الكل»: nothing stays, older services typed as text included. */
  async removeAll(identityId: string, identityType: string) {
    await this.office(identityId, identityType);
    return this.change(
      identityId,
      async (tx) => {
        await tx.companyService.deleteMany({ where: { identityId } });
      },
      { dropTyped: true },
    );
  }

  /**
   * Changes the rows and the legacy text together, one change at a time per
   * office: two switches tapped quickly would each write the text from what
   * they read. Returns the list after it.
   */
  private change(
    identityId: string,
    apply: (
      tx: Prisma.TransactionClient,
      rows: { id: string; type: string; title: string | null }[],
      text: string | null,
    ) => Promise<void>,
    { dropTyped = false } = {},
  ) {
    return this.prisma.$transaction(async (tx) => {
      await lockKeys(tx, `office-services:${identityId}`);
      const [before, data] = await Promise.all([
        tx.companyService.findMany({ where: { identityId } }),
        tx.officeIdentityData.findUniqueOrThrow({
          where: { identityId },
          select: { services: true },
        }),
      ]);
      await apply(tx, before, data.services);
      const after = await tx.companyService.findMany({
        where: { identityId },
        orderBy: { createdAt: 'desc' },
      });
      await tx.officeIdentityData.update({
        where: { identityId },
        data: {
          services: officeServicesText(
            dropTyped ? null : data.services,
            before,
            // The text reads oldest first, as services were added
            [...after].reverse(),
          ),
        },
      });
      return { services: after.map(view) };
    });
  }
}
