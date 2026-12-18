import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { CompanyClientsService } from '../../company-clients/company-clients.service';
import { computeStoryAudience } from '../audience/story-audience.resolver';
import { segmentClientIds } from './segment-clients';
import {
  parseSegmentRules,
  type SegmentRules,
  storedRules,
} from './segment-rules';
import type { CreateSegmentDto, UpdateSegmentDto } from './segments.dto';

/** Enough for any business; keeps the audience sheet short. */
export const MAX_SEGMENTS = 30;

export interface SegmentView {
  id: string;
  name: string;
  rules: SegmentRules | null;
  // Who would get a story sent to it now (app clients, blocks applied)
  count: number;
  updatedAt: Date;
}

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

/**
 * Business Stories A2 «شرائح ذكية»: a company's or office's saved rules
 * over its own client book. Counts come from the same function publish
 * uses, so a segment's count is what a story sent to it would reach now.
 * Another business's segment is 404.
 */
@Injectable()
export class SegmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clients: CompanyClientsService,
  ) {}

  async list(businessId: string, now = new Date()): Promise<SegmentView[]> {
    await this.clients.companyOf(businessId);
    const rows = await this.prisma.audienceSegment.findMany({
      where: { businessIdentityId: businessId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    const rules = rows.map((r) => storedRules(r.rules));
    const matched = await segmentClientIds(
      this.prisma,
      businessId,
      rules.map((r) => r ?? { op: 'ALL', conditions: [] }),
      now,
    );
    const counts = await Promise.all(
      matched.map((ids) => this.reach(businessId, ids)),
    );
    return rows.map((r, i) => ({
      id: r.id,
      name: r.name,
      rules: rules[i],
      count: counts[i].count,
      updatedAt: r.updatedAt,
    }));
  }

  /** «عدد العملاء» while editing: who these rules reach now. */
  async count(businessId: string, input: unknown, now = new Date()) {
    await this.clients.companyOf(businessId);
    const rules = parseSegmentRules(input);
    const [ids] = await segmentClientIds(this.prisma, businessId, [rules], now);
    return this.reach(businessId, ids);
  }

  async create(businessId: string, dto: CreateSegmentDto) {
    await this.clients.companyOf(businessId);
    const rules = parseSegmentRules(dto.rules);
    const total = await this.prisma.audienceSegment.count({
      where: { businessIdentityId: businessId },
    });
    if (total >= MAX_SEGMENTS) {
      throw new BadRequestException(
        `يمكنك إنشاء ${MAX_SEGMENTS} شريحة على الأكثر`,
      );
    }
    try {
      const row = await this.prisma.audienceSegment.create({
        data: {
          businessIdentityId: businessId,
          name: dto.name,
          rules: rules as unknown as Prisma.InputJsonValue,
        },
        select: { id: true },
      });
      return this.one(businessId, row.id);
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new ConflictException('يوجد شريحة بهذا الاسم');
      }
      throw e;
    }
  }

  async update(businessId: string, id: string, dto: UpdateSegmentDto) {
    await this.segmentOf(businessId, id);
    const rules =
      dto.rules === undefined ? undefined : parseSegmentRules(dto.rules);
    try {
      await this.prisma.audienceSegment.update({
        where: { id },
        data: {
          ...(dto.name === undefined ? {} : { name: dto.name }),
          ...(rules
            ? { rules: rules as unknown as Prisma.InputJsonValue }
            : {}),
        },
      });
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new ConflictException('يوجد شريحة بهذا الاسم');
      }
      throw e;
    }
    return this.one(businessId, id);
  }

  async remove(businessId: string, id: string): Promise<void> {
    await this.segmentOf(businessId, id);
    await this.prisma.audienceSegment.delete({ where: { id } });
  }

  async one(businessId: string, id: string): Promise<SegmentView> {
    const row = await this.segmentOf(businessId, id);
    const rules = storedRules(row.rules);
    const [ids] = await segmentClientIds(this.prisma, businessId, [
      rules ?? { op: 'ALL', conditions: [] },
    ]);
    const { count } = await this.reach(businessId, ids);
    return {
      id: row.id,
      name: row.name,
      rules,
      count,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Of these book entries, who a story would reach (app clients, not
   * blocked, not the business's own account), and who can't (outside the
   * app): computeStoryAudience, as publish.
   */
  private async reach(businessId: string, clientIds: string[]) {
    if (clientIds.length === 0) return { count: 0, outsideApp: 0 };
    const computed = await computeStoryAudience(this.prisma, businessId, {
      mode: 'SELECTED',
      clientIds,
    });
    return {
      count: computed?.members.length ?? 0,
      outsideApp: computed?.externalClientIds.length ?? 0,
    };
  }

  private async segmentOf(businessId: string, id: string) {
    await this.clients.companyOf(businessId);
    const row = await this.prisma.audienceSegment.findFirst({
      where: { id, businessIdentityId: businessId },
    });
    if (!row) throw new NotFoundException('الشريحة غير موجودة');
    return row;
  }
}
