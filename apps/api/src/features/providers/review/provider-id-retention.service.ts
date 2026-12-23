import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { StorageService } from '../../../core/storage/storage.service';
import { AdminAuditLogService } from '../../admin/services/audit/admin-audit-log.service';

/** The owner's rule (2026-12-20): ID images go 90 days after the decision. */
export const ID_IMAGES_KEEP_DAYS = 90;
// The prefix the sign-up uploads them under (providers.service.ts)
export const ID_CHECK_PREFIX = 'provider-id-checks/';
// A file this young may belong to an upload still being saved
const ORPHAN_MIN_AGE_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH = 100;

export interface RetentionResult {
  checks: number;
  filesDeleted: number;
  failed: number;
  orphansDeleted: number;
}

const keysOf = (c: {
  frontKey: string | null;
  backKey: string | null;
  selfieKey: string | null;
}) => [c.frontKey, c.backKey, c.selfieKey].filter((k): k is string => !!k);

/**
 * Daily: deletes civil ID images ID_IMAGES_KEEP_DAYS after the decision on
 * their check (approved, changes requested, rejected), and those of a check
 * never sent that long after it was saved. The row stays as the record of
 * what was decided (number, expiry, status, dates), with imagesDeletedAt.
 * Safe to repeat: a row is only marked once its files are really gone, and
 * a run that fails part way picks up the rest the next day. Not behind the
 * individual-providers flag: images uploaded while it was on still go.
 */
@Injectable()
export class ProviderIdRetentionService {
  private readonly logger = new Logger(ProviderIdRetentionService.name);
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly audit: AdminAuditLogService,
  ) {}

  @Cron('0 15 3 * * *', {
    name: 'provider-id-retention',
    timeZone: 'Asia/Kuwait',
  })
  async run(now = new Date()): Promise<RetentionResult> {
    const result: RetentionResult = {
      checks: 0,
      filesDeleted: 0,
      failed: 0,
      orphansDeleted: 0,
    };
    if (this.running) return result;
    this.running = true;
    try {
      await this.purgeDue(now, result);
      await this.reconcileOrphans(now, result);
    } catch (error) {
      this.logger.error('Provider ID image retention failed', error as Error);
    } finally {
      this.running = false;
    }
    if (result.checks || result.failed || result.orphansDeleted) {
      this.logger.log(
        `Provider ID images: ${result.checks} check(s) cleared, ${result.filesDeleted} file(s) deleted, ${result.failed} failed, ${result.orphansDeleted} orphan(s)`,
      );
    }
    return result;
  }

  /** The checks whose images are due, oldest first. */
  dueWhere(now: Date): Prisma.ProviderIdentityCheckWhereInput {
    const cutoff = new Date(now.getTime() - ID_IMAGES_KEEP_DAYS * DAY_MS);
    return {
      imagesDeletedAt: null,
      OR: [
        { frontKey: { not: null } },
        { backKey: { not: null } },
        { selfieKey: { not: null } },
      ],
      AND: [
        {
          OR: [
            {
              status: { in: ['APPROVED', 'CHANGES_REQUESTED', 'REJECTED'] },
              reviewedAt: { lte: cutoff },
            },
            // Saved during a sign-up that was never sent
            { status: 'DRAFT', updatedAt: { lte: cutoff } },
          ],
        },
      ],
    };
  }

  private async purgeDue(now: Date, result: RetentionResult) {
    let cursor: string | undefined;
    for (;;) {
      const batch = await this.prisma.providerIdentityCheck.findMany({
        where: this.dueWhere(now),
        orderBy: { id: 'asc' },
        take: BATCH,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        select: {
          id: true,
          identityId: true,
          status: true,
          frontKey: true,
          backKey: true,
          selfieKey: true,
          identity: { select: { userId: true } },
        },
      });
      if (!batch.length) return;
      cursor = batch[batch.length - 1].id;

      for (const check of batch) {
        const keys = keysOf(check);
        const { failed } = await this.storage.deleteKeysReporting(keys);
        if (failed.length) {
          // Kept as it is: tried again tomorrow
          result.failed += failed.length;
          continue;
        }
        const marked = await this.prisma.providerIdentityCheck.updateMany({
          where: { id: check.id, imagesDeletedAt: null },
          data: {
            frontKey: null,
            backKey: null,
            selfieKey: null,
            imagesDeletedAt: now,
          },
        });
        if (marked.count === 0) continue;
        result.checks += 1;
        result.filesDeleted += keys.length;
        await this.audit.log({
          actorType: 'SYSTEM',
          action: 'PROVIDER_ID_IMAGES_DELETED',
          targetType: 'PROVIDER_ID_CHECK',
          targetId: check.id,
          targetUserId: check.identity.userId,
          metadata: {
            identityId: check.identityId,
            status: check.status,
            files: keys.length,
            keepDays: ID_IMAGES_KEEP_DAYS,
          },
        });
      }
      if (batch.length < BATCH) return;
    }
  }

  /**
   * Files under provider-id-checks/ that no check row names any more: left
   * when an account or profile was deleted (its rows cascade away without
   * touching S3), or an upload whose save failed. Production only, as the
   * stories' reconcile: a development database doesn't know production's
   * rows and may share its bucket, so there this would delete real files.
   */
  private async reconcileOrphans(now: Date, result: RetentionResult) {
    if (process.env.NODE_ENV !== 'production') return;
    let token: string | undefined;
    do {
      const page = await this.storage.listKeys(ID_CHECK_PREFIX, token);
      token = page.nextToken ?? undefined;
      const old = page.objects
        .filter(
          (o) =>
            !!o.lastModified &&
            now.getTime() - o.lastModified.getTime() > ORPHAN_MIN_AGE_MS,
        )
        .map((o) => o.key);
      if (!old.length) continue;
      const rows = await this.prisma.providerIdentityCheck.findMany({
        where: {
          OR: [
            { frontKey: { in: old } },
            { backKey: { in: old } },
            { selfieKey: { in: old } },
          ],
        },
        select: { frontKey: true, backKey: true, selfieKey: true },
      });
      const known = new Set(rows.flatMap(keysOf));
      const orphans = old.filter((k) => !known.has(k));
      if (!orphans.length) continue;
      const { failed } = await this.storage.deleteKeysReporting(orphans);
      result.failed += failed.length;
      result.orphansDeleted += orphans.length - failed.length;
    } while (token);
  }
}
