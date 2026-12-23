import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { AdminExportJob, AdminExportStatus } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { StorageService } from '../../../core/storage/storage.service';
import { AdminService } from '../admin.service';
import { AdminUsersFilterDto } from '../dto/admin-users-filter.dto';
import { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import {
  ExportUserRow,
  USERS_CSV_HEADERS,
  usersCsvRow,
} from '../services/dashboard/admin-export.service';
import {
  AUDIT_CSV_HEADERS,
  AuditExportFilterDto,
  AuditExportRow,
  EXPORT_FILE_HOURS,
  EXPORT_HISTORY_DAYS,
  EXPORT_JOB_MAX_ROWS,
  EXPORT_PAGE_SIZE,
  auditCsvRow,
  csvFile,
} from './export-datasets';

const HOUR = 3600_000;
// A RUNNING job older than this was cut off (the API restarted)
const STUCK_MINUTES = 30;
// Jobs built per run; the rest wait for the next minute
const JOBS_PER_RUN = 3;

export const exportsPrefix = () =>
  (process.env.ADMIN_EXPORTS_PREFIX ?? 'exports').replace(/\/+$/, '');

/** A message for the history page; the details go to the log. */
class ExportFailure extends Error {}

interface PageResult<T> {
  rows: T[];
  total: number;
}

/**
 * export-worker (super-admin plan P2-7), every minute and right after a
 * request: builds waiting exports one by one into a private S3 object
 * under exports/, deletes files 24 hours after they are ready, marks cut-
 * off jobs failed and drops history older than 365 days.
 *
 * The bucket makes every prefix public except a few: after each upload the
 * file is checked from outside, and if anyone could read it, it is deleted
 * and the job fails (add exports/* to the policy's private prefixes).
 */
@Injectable()
export class AdminExportWorkerService {
  private readonly logger = new Logger(AdminExportWorkerService.name);
  private running: Promise<number> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly admin: AdminService,
    private readonly audit: AdminAuditLogService,
  ) {}

  @Cron('* * * * *', { name: 'export-worker' })
  async scheduled(): Promise<number> {
    return this.run();
  }

  /** One run at a time; returns how many jobs it finished or expired. */
  run(now = new Date()): Promise<number> {
    if (!this.running)
      this.running = this.work(now).finally(() => {
        this.running = null;
      });
    return this.running;
  }

  private async work(now: Date): Promise<number> {
    let done = await this.housekeeping(now);
    for (let i = 0; i < JOBS_PER_RUN; i++) {
      const job = await this.claimNext(now);
      if (!job) break;
      await this.build(job);
      done++;
    }
    return done;
  }

  private async housekeeping(now: Date): Promise<number> {
    const expired = await this.prisma.adminExportJob.findMany({
      where: { status: AdminExportStatus.READY, expiresAt: { lte: now } },
      select: { id: true, s3Key: true },
      take: 100,
    });
    for (const e of expired) {
      if (e.s3Key) await this.storage.deleteKey(e.s3Key);
      await this.prisma.adminExportJob.update({
        where: { id: e.id },
        data: { status: AdminExportStatus.EXPIRED, s3Key: null },
      });
    }
    await this.prisma.adminExportJob.updateMany({
      where: {
        status: AdminExportStatus.RUNNING,
        startedAt: { lt: new Date(now.getTime() - STUCK_MINUTES * 60_000) },
      },
      data: {
        status: AdminExportStatus.FAILED,
        finishedAt: now,
        error: 'توقف أثناء الإعداد (أُعيد تشغيل الخادم). اطلبه مرة أخرى.',
      },
    });
    await this.prisma.adminExportJob.deleteMany({
      where: {
        status: { in: [AdminExportStatus.EXPIRED, AdminExportStatus.FAILED] },
        createdAt: {
          lt: new Date(now.getTime() - EXPORT_HISTORY_DAYS * 24 * HOUR),
        },
      },
    });
    return expired.length;
  }

  /** The oldest waiting job, taken so no other run builds it too. */
  private async claimNext(now: Date): Promise<AdminExportJob | null> {
    const next = await this.prisma.adminExportJob.findFirst({
      where: { status: AdminExportStatus.PENDING },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    if (!next) return null;
    const { count } = await this.prisma.adminExportJob.updateMany({
      where: { id: next.id, status: AdminExportStatus.PENDING },
      data: { status: AdminExportStatus.RUNNING, startedAt: now },
    });
    if (count === 0) return null;
    return this.prisma.adminExportJob.findUnique({ where: { id: next.id } });
  }

  private async build(job: AdminExportJob): Promise<void> {
    let key: string | null = null;
    try {
      const { csv, rowCount } = await this.csvFor(job);
      const body = Buffer.from(csv, 'utf8');
      key = await this.storage.uploadPrivate(
        body,
        exportsPrefix(),
        '.csv',
        'text/csv; charset=utf-8',
      );
      if (await this.storage.isPubliclyReadable(key)) {
        await this.storage.deleteKey(key);
        key = null;
        throw new ExportFailure(
          `مكان الملفات ليس خاصاً: أضف ${exportsPrefix()}/* إلى الأجزاء الخاصة في سياسة حاوية S3. حُذف الملف.`,
        );
      }
      const finishedAt = new Date();
      await this.prisma.adminExportJob.update({
        where: { id: job.id },
        data: {
          status: AdminExportStatus.READY,
          s3Key: key,
          rowCount,
          bytes: body.length,
          finishedAt,
          expiresAt: new Date(finishedAt.getTime() + EXPORT_FILE_HOURS * HOUR),
        },
      });
    } catch (error) {
      if (key) await this.storage.deleteKey(key);
      const message =
        error instanceof ExportFailure
          ? error.message
          : 'تعذر إعداد الملف. حاول مرة أخرى.';
      if (!(error instanceof ExportFailure))
        this.logger.error(
          `export ${job.id} (${job.dataset}) failed: ${String(error)}`,
        );
      await this.prisma.adminExportJob.update({
        where: { id: job.id },
        data: {
          status: AdminExportStatus.FAILED,
          finishedAt: new Date(),
          error: message,
        },
      });
    }
  }

  private async csvFor(
    job: AdminExportJob,
  ): Promise<{ csv: string; rowCount: number }> {
    const filters = (job.filters ?? {}) as Record<string, unknown>;
    if (job.dataset === 'users') {
      const f = plainToInstance(AdminUsersFilterDto, filters);
      const rows = await this.collect<ExportUserRow>(async (page) => {
        const res = (await this.admin.getUsers({
          ...f,
          page,
          limit: EXPORT_PAGE_SIZE,
        })) as {
          data: ExportUserRow[];
          meta?: { total?: number };
        };
        return {
          rows: res.data,
          total: Number(res.meta?.total ?? res.data.length),
        };
      });
      return {
        csv: csvFile(USERS_CSV_HEADERS, rows.map(usersCsvRow)),
        rowCount: rows.length,
      };
    }
    if (job.dataset === 'audit') {
      const f = plainToInstance(AuditExportFilterDto, filters);
      // Up to the moment it was asked for (its own request included, written
      // in the same transaction): new entries don't shift the pages
      const asked = new Date(job.createdAt.getTime() + 1000);
      const to = f.to && f.to < asked ? f.to : asked;
      const rows = await this.collect<AuditExportRow>(async (page) => {
        const res = await this.audit.query({
          ...f,
          to,
          page,
          limit: EXPORT_PAGE_SIZE,
        });
        return { rows: res.data, total: res.meta.total };
      });
      return {
        csv: csvFile(AUDIT_CSV_HEADERS, rows.map(auditCsvRow)),
        rowCount: rows.length,
      };
    }
    throw new ExportFailure('نوع تصدير غير معروف');
  }

  /** Every page, refusing (not cutting) more than the cap. */
  private async collect<T>(
    page: (n: number) => Promise<PageResult<T>>,
  ): Promise<T[]> {
    const first = await page(1);
    if (first.total > EXPORT_JOB_MAX_ROWS)
      throw new ExportFailure(
        `النتائج ${first.total.toLocaleString('en-US')} صفاً، والحد ${EXPORT_JOB_MAX_ROWS.toLocaleString('en-US')}. ضيّق التصفية ثم اطلبه مرة أخرى.`,
      );
    const rows = [...first.rows];
    for (
      let n = 2;
      rows.length < first.total &&
      n <= Math.ceil(first.total / EXPORT_PAGE_SIZE);
      n++
    ) {
      const next = await page(n);
      if (next.rows.length === 0) break;
      rows.push(...next.rows);
    }
    return rows.slice(0, EXPORT_JOB_MAX_ROWS);
  }
}
