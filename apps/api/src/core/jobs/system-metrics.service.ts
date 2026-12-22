import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { requestMetrics } from '../observability/request-metrics';

const DAY_MS = 24 * 60 * 60 * 1000;
export const SYSTEM_RETENTION_DAYS = 30;

/**
 * Keeps «صحة النظام»'s history (super-admin plan P1-6): each finished
 * minute of request metrics goes to RequestMetricMinute (the in-memory
 * metrics forget them on restart), and anything older than 30 days is
 * deleted, together with old JobRun rows.
 */
@Injectable()
export class SystemMetricsService {
  private readonly logger = new Logger(SystemMetricsService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async flushMinutes(now = Date.now()): Promise<number> {
    const rows = requestMetrics.drainFinishedMinutes(now);
    if (rows.length === 0) return 0;
    const { count } = await this.prisma.requestMetricMinute.createMany({
      data: rows,
      skipDuplicates: true,
    });
    return count;
  }

  @Cron('30 4 * * *', { timeZone: 'Asia/Kuwait' })
  async pruneHistory(now = new Date()): Promise<number> {
    const before = new Date(now.getTime() - SYSTEM_RETENTION_DAYS * DAY_MS);
    const [metrics, runs] = await Promise.all([
      this.prisma.requestMetricMinute.deleteMany({
        where: { minute: { lt: before } },
      }),
      this.prisma.jobRun.deleteMany({ where: { startedAt: { lt: before } } }),
    ]);
    this.logger.log(
      `pruned ${metrics.count} metric minutes and ${runs.count} job runs`,
    );
    return metrics.count + runs.count;
  }
}
