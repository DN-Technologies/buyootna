import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { JobRunStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { JobRunSink, jobRunRecorder } from './job-run.hook';

const ERROR_CHARS = 2000;

export const errorText = (error: unknown): string => {
  const text =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === 'string'
        ? error
        : (JSON.stringify(error) ?? String(error));
  return text.slice(0, ERROR_CHARS);
};

/** Writes each @Cron run to JobRun (see job-run.hook.ts). */
@Injectable()
export class JobRunService
  implements JobRunSink, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(JobRunService.name);
  private warned = false;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    jobRunRecorder.sink = this;
  }

  onModuleDestroy() {
    if (jobRunRecorder.sink === this) jobRunRecorder.sink = null;
  }

  async started(job: string, at: Date): Promise<string | null> {
    try {
      const row = await this.prisma.jobRun.create({
        data: { job, startedAt: at },
        select: { id: true },
      });
      return row.id;
    } catch (error) {
      this.warnOnce(error);
      return null;
    }
  }

  async finished(
    id: string | null,
    job: string,
    startedAt: Date,
    result:
      { ok: true; rowsAffected: number | null } | { ok: false; error: unknown },
  ): Promise<void> {
    const finishedAt = new Date();
    const data = {
      finishedAt,
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      status: result.ok ? JobRunStatus.OK : JobRunStatus.FAILED,
      rowsAffected: result.ok ? result.rowsAffected : null,
      error: result.ok ? null : errorText(result.error),
    };
    try {
      if (id) await this.prisma.jobRun.update({ where: { id }, data });
      // The start wasn't written (DB blip): still keep the outcome
      else
        await this.prisma.jobRun.create({ data: { job, startedAt, ...data } });
    } catch (error) {
      this.warnOnce(error);
    }
  }

  // A database that is down would otherwise log once per job per minute
  private warnOnce(error: unknown) {
    if (this.warned) return;
    this.warned = true;
    this.logger.warn(`job runs not recorded: ${errorText(error)}`);
  }
}
