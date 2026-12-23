import {
  BadRequestException,
  ForbiddenException,
  GoneException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AdminExportJob, AdminExportStatus } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { StorageService } from '../../../core/storage/storage.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { AdminAccessService } from '../access/admin-access.service';
import type { AdminPermission } from '../access/admin-permissions';
import { permissionsEnforced } from '../access/admin-permissions.guard';
import { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import { AdminExportWorkerService } from './admin-export-worker.service';
import {
  DATASETS,
  EXPORTS_FLAG,
  EXPORT_LINK_SECONDS,
  EXPORT_MAX_ACTIVE,
  ExportDataset,
  exportFileName,
} from './export-datasets';

/**
 * Export jobs (super-admin plan P2-7): asking for one, the history, and
 * the download link. Every request and every link is in the audit log,
 * written before it is answered: no entry, no file.
 */
@Injectable()
export class AdminExportJobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly flags: FeatureFlagsService,
    private readonly access: AdminAccessService,
    private readonly audit: AdminAuditLogService,
    private readonly worker: AdminExportWorkerService,
  ) {}

  async request(
    adminId: string,
    dataset: ExportDataset,
    rawFilters: Record<string, unknown> = {},
  ) {
    if (!(await this.flags.isEnabled(EXPORTS_FLAG, adminId)))
      throw new ForbiddenException('التصدير في الخلفية غير مفعّل لحسابك');
    const def = DATASETS[dataset];
    await this.assertCan(adminId, def.permission);
    const filters = await checkedFilters(dataset, rawFilters);

    const active = await this.prisma.adminExportJob.count({
      where: {
        requestedById: adminId,
        status: { in: [AdminExportStatus.PENDING, AdminExportStatus.RUNNING] },
      },
    });
    if (active >= EXPORT_MAX_ACTIVE)
      throw new HttpException(
        `لديك ${EXPORT_MAX_ACTIVE} عمليات تصدير قيد الإعداد. انتظر حتى ينتهي أحدها.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );

    const job = await this.prisma.$transaction(async (tx) => {
      const created = await tx.adminExportJob.create({
        data: { requestedById: adminId, dataset, filters },
      });
      await this.audit.record(
        {
          actorAdminId: adminId,
          action: 'EXPORT_REQUESTED',
          targetType: 'ADMIN_EXPORT',
          targetId: created.id,
          metadata: { dataset, filters, format: 'csv' },
        },
        tx,
      );
      return created;
    });
    // Start now instead of at the next minute; failures stay on the job
    void this.worker.run().catch(() => undefined);
    return this.view(job, adminId, new Map());
  }

  async list(
    adminId: string,
    q: { page?: number; limit?: number; all?: boolean },
  ) {
    if (q.all) await this.assertCan(adminId, 'audit.view');
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const where = q.all ? {} : { requestedById: adminId };
    const [total, rows] = await Promise.all([
      this.prisma.adminExportJob.count({ where }),
      this.prisma.adminExportJob.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    const ids = [...new Set(rows.map((r) => r.requestedById))];
    const names = new Map(
      (
        await this.prisma.user.findMany({
          where: { id: { in: ids } },
          select: { id: true, name: true, email: true },
        })
      ).map((u) => [u.id, u.name || u.email || null]),
    );
    return {
      data: rows.map((r) => this.view(r, adminId, names)),
      meta: {
        total,
        currentPage: page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * A 15-minute link to the file, for the admin who asked for it only, who
   * must still hold the dataset's permission. Audited before it is given.
   */
  async link(adminId: string, id: string) {
    const job = await this.prisma.adminExportJob.findUnique({ where: { id } });
    if (!job) throw new NotFoundException('عملية التصدير غير موجودة');
    if (job.requestedById !== adminId)
      throw new ForbiddenException('يحمّل الملف من طلبه فقط');
    const now = Date.now();
    if (
      job.status !== AdminExportStatus.READY ||
      !job.s3Key ||
      !job.expiresAt ||
      job.expiresAt.getTime() <= now
    )
      throw new GoneException('الملف غير متاح: لم يجهز بعد أو انتهت صلاحيته');
    const dataset = job.dataset as ExportDataset;
    const def = DATASETS[dataset];
    if (!def) throw new GoneException('نوع تصدير غير معروف');
    await this.assertCan(adminId, def.permission);

    const seconds = Math.max(
      1,
      Math.min(
        EXPORT_LINK_SECONDS,
        Math.floor((job.expiresAt.getTime() - now) / 1000),
      ),
    );
    await this.prisma.$transaction(async (tx) => {
      await tx.adminExportJob.update({
        where: { id },
        data: {
          downloadCount: { increment: 1 },
          lastDownloadedAt: new Date(now),
        },
      });
      await this.audit.record(
        {
          actorAdminId: adminId,
          action: 'EXPORT_DOWNLOADED',
          targetType: 'ADMIN_EXPORT',
          targetId: id,
          metadata: { dataset, rowCount: job.rowCount, linkSeconds: seconds },
        },
        tx,
      );
    });
    const url = await this.storage.signedUrl(
      job.s3Key,
      seconds,
      exportFileName(dataset, job.createdAt),
    );
    return { url, expiresAt: new Date(now + seconds * 1000).toISOString() };
  }

  private async assertCan(adminId: string, permission: AdminPermission) {
    if (!permissionsEnforced()) return;
    const grants = await this.access.grantsFor(adminId);
    if (!grants.permissions.has(permission))
      throw new ForbiddenException({
        statusCode: 403,
        code: 'ADMIN_PERMISSION_REQUIRED',
        message: 'لا تملك صلاحية لهذا الإجراء',
        required: [permission],
      });
  }

  private view(
    job: AdminExportJob,
    adminId: string,
    names: Map<string, string | null>,
  ) {
    const mine = job.requestedById === adminId;
    const ready =
      job.status === AdminExportStatus.READY &&
      !!job.expiresAt &&
      job.expiresAt.getTime() > Date.now();
    return {
      id: job.id,
      dataset: job.dataset,
      title: DATASETS[job.dataset as ExportDataset]?.title ?? job.dataset,
      filters: job.filters,
      status: job.status,
      rowCount: job.rowCount,
      bytes: job.bytes,
      error: job.error,
      createdAt: job.createdAt.toISOString(),
      finishedAt: job.finishedAt?.toISOString() ?? null,
      expiresAt: job.expiresAt?.toISOString() ?? null,
      downloadCount: job.downloadCount,
      lastDownloadedAt: job.lastDownloadedAt?.toISOString() ?? null,
      requestedBy: {
        id: job.requestedById,
        name: names.get(job.requestedById) ?? null,
      },
      mine,
      canDownload: mine && ready,
    };
  }
}

/**
 * The filters checked against the dataset's DTO (unknown keys refused),
 * as plain JSON without paging: what is stored, audited and used.
 */
export async function checkedFilters(
  dataset: ExportDataset,
  raw: Record<string, unknown>,
): Promise<Record<string, string | number | boolean>> {
  const def = DATASETS[dataset];
  const instance = plainToInstance(def.filtersDto, raw);
  const errors = await validate(instance, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errors.length > 0)
    throw new BadRequestException(
      errors.flatMap((e) =>
        Object.values(e.constraints ?? { [e.property]: e.property }),
      ),
    );
  const plain = JSON.parse(JSON.stringify(instance)) as Record<
    string,
    string | number | boolean
  >;
  delete plain.page;
  delete plain.limit;
  return plain;
}
