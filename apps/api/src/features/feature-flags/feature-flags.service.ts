import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { AdminActionType, FeatureFlag, FeatureFlagState } from '@prisma/client';
import { createHash } from 'crypto';

import { PrismaService } from '../../core/prisma/prisma.service';
import { AdminAuditLogService } from '../admin/services/audit/admin-audit-log.service';
import {
  CreateFeatureFlagDto,
  UpdateFeatureFlagDto,
} from './dto/feature-flag.dto';

// Flags are read on many requests; a short cache keeps that to one query
// every few seconds. An admin change clears it on this instance.
const CACHE_MS = 15_000;

/**
 * A stable 0..99 bucket for (flag, user): the same account always lands in
 * the same bucket for a flag, so raising `percent` only adds people, and
 * different flags pick different people.
 */
export const bucketOf = (key: string, userId: string): number =>
  createHash('sha256').update(`${key}:${userId}`).digest().readUInt32BE(0) %
  100;

/** Whether a flag is on for this caller (userId null = signed out). */
export function isOnFor(flag: FeatureFlag, userId: string | null): boolean {
  switch (flag.state) {
    case FeatureFlagState.ON:
      return true;
    case FeatureFlagState.OFF:
      return false;
    case FeatureFlagState.TESTERS:
      return !!userId && flag.testerUserIds.includes(userId);
    case FeatureFlagState.PERCENT:
      if (!userId) return false;
      return (
        flag.testerUserIds.includes(userId) ||
        bucketOf(flag.key, userId) < flag.percent
      );
    default:
      return false;
  }
}

/**
 * Feature flags (docs/architecture/feature-flags.md). Each environment has
 * its own database, so the same flag can be ON on the development server
 * and OFF in production. An unknown flag is off.
 */
@Injectable()
export class FeatureFlagsService {
  private cache: { at: number; flags: FeatureFlag[] } | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AdminAuditLogService,
  ) {}

  private async all(): Promise<FeatureFlag[]> {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) {
      return this.cache.flags;
    }
    const flags = await this.prisma.featureFlag.findMany({
      orderBy: { key: 'asc' },
    });
    this.cache = { at: Date.now(), flags };
    return flags;
  }

  /** For API code: is `key` on for this user? Unknown flags are off. */
  async isEnabled(key: string, userId: string | null): Promise<boolean> {
    const flag = (await this.all()).find((f) => f.key === key);
    return !!flag && isOnFor(flag, userId);
  }

  /** What the app gets: every flag resolved for the caller. */
  async resolvedFor(userId: string | null): Promise<Record<string, boolean>> {
    return Object.fromEntries(
      (await this.all()).map((flag) => [flag.key, isOnFor(flag, userId)]),
    );
  }

  // --- Admin ---

  list(): Promise<FeatureFlag[]> {
    return this.prisma.featureFlag.findMany({ orderBy: { key: 'asc' } });
  }

  async create(dto: CreateFeatureFlagDto, adminUserId: string) {
    const exists = await this.prisma.featureFlag.findUnique({
      where: { key: dto.key },
    });
    if (exists) throw new ConflictException('هذا المفتاح موجود مسبقاً');
    const flag = await this.prisma.featureFlag.create({
      data: {
        key: dto.key,
        description: dto.description?.trim() ?? '',
        state: dto.state ?? FeatureFlagState.OFF,
        percent: dto.percent ?? 0,
        testerUserIds: unique(dto.testerUserIds ?? []),
      },
    });
    this.cache = null;
    await this.auditLog.log({
      actorAdminId: adminUserId,
      action: AdminActionType.FEATURE_FLAG_UPDATED,
      targetType: 'FEATURE_FLAG',
      targetId: flag.key,
      metadata: { created: { ...dto } },
    });
    return flag;
  }

  async update(key: string, dto: UpdateFeatureFlagDto, adminUserId: string) {
    const existing = await this.prisma.featureFlag.findUnique({
      where: { key },
    });
    if (!existing) throw new NotFoundException('المفتاح غير موجود');
    const flag = await this.prisma.featureFlag.update({
      where: { key },
      data: {
        description: dto.description?.trim(),
        state: dto.state,
        percent: dto.percent,
        testerUserIds: dto.testerUserIds
          ? unique(dto.testerUserIds)
          : undefined,
      },
    });
    this.cache = null;
    await this.auditLog.log({
      actorAdminId: adminUserId,
      action: AdminActionType.FEATURE_FLAG_UPDATED,
      targetType: 'FEATURE_FLAG',
      targetId: key,
      metadata: {
        before: {
          state: existing.state,
          percent: existing.percent,
          testerUserIds: existing.testerUserIds,
        },
        changes: { ...dto },
      },
    });
    return flag;
  }
}

const unique = (ids: string[]) => [
  ...new Set(ids.map((id) => id.trim()).filter(Boolean)),
];
