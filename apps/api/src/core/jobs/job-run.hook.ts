import { Logger } from '@nestjs/common';
import { ScheduleExplorer } from '@nestjs/schedule/dist/schedule.explorer';
import {
  SCHEDULE_CRON_OPTIONS,
  SCHEDULER_TYPE,
} from '@nestjs/schedule/dist/schedule.constants';
import { SchedulerType } from '@nestjs/schedule/dist/enums/scheduler-type.enum';

/** Where a job's runs are written (JobRunService). */
export interface JobRunSink {
  started(job: string, at: Date): Promise<string | null>;
  finished(
    id: string | null,
    job: string,
    startedAt: Date,
    result:
      { ok: true; rowsAffected: number | null } | { ok: false; error: unknown },
  ): Promise<void>;
}

export interface KnownJob {
  job: string;
  cron: string | null;
  timeZone: string | null;
}

const logger = new Logger('JobRunHook');

/**
 * Records every run of every @Cron method as a JobRun (super-admin plan
 * P1-6, «صحة النظام»), without touching the job files: @nestjs/schedule
 * hands each cron method to ScheduleExplorer.wrapFunctionInTryCatchBlocks
 * (which catches and logs a failure, so the job can't be watched from
 * outside); this hook wraps the method first, so the run is timed and its
 * error seen before that. Interval and timeout methods are left as they
 * are. Writing a run can never stop or fail the job itself.
 */
export interface JobRunRecorder {
  sink: JobRunSink | null;
  known: Map<string, KnownJob>;
  track<T>(job: string, run: () => Promise<T> | T): Promise<T>;
}

export const jobRunRecorder: JobRunRecorder = {
  sink: null,
  known: new Map<string, KnownJob>(),

  async track<T>(job: string, run: () => Promise<T> | T): Promise<T> {
    const sink = jobRunRecorder.sink;
    const startedAt = new Date();
    let id: string | null = null;
    if (sink) id = await sink.started(job, startedAt).catch(() => null);
    try {
      const value = await run();
      await sink
        ?.finished(id, job, startedAt, {
          ok: true,
          rowsAffected:
            typeof value === 'number' && Number.isInteger(value) ? value : null,
        })
        .catch(() => undefined);
      return value;
    } catch (error) {
      await sink
        ?.finished(id, job, startedAt, { ok: false, error })
        .catch(() => undefined);
      throw error;
    }
  },
};

type JobMethod = (...args: unknown[]) => unknown;
type Wrapped = (...args: unknown[]) => Promise<void>;
type WrapFn = (methodRef: JobMethod, instance: object) => Wrapped;

let installed = false;

/** Install once, before the Nest app is created (imported by JobsModule). */
export function installJobRunHook(): boolean {
  if (installed) return true;
  const proto = ScheduleExplorer?.prototype as unknown as {
    wrapFunctionInTryCatchBlocks?: WrapFn;
  };
  const original = proto?.wrapFunctionInTryCatchBlocks;
  if (typeof original !== 'function') {
    // A new @nestjs/schedule renamed it: jobs still run, just unrecorded
    logger.warn('ScheduleExplorer.wrapFunctionInTryCatchBlocks not found');
    return false;
  }
  const wrap = (explorer: unknown, methodRef: JobMethod, instance: object) =>
    Reflect.apply(original, explorer, [methodRef, instance]);
  proto.wrapFunctionInTryCatchBlocks = function (
    this: unknown,
    methodRef: JobMethod,
    instance: object,
  ): Wrapped {
    if (Reflect.getMetadata(SCHEDULER_TYPE, methodRef) !== SchedulerType.CRON)
      return wrap(this, methodRef, instance);
    const job = `${instance.constructor.name}.${methodRef.name}`;
    const options = Reflect.getMetadata(SCHEDULE_CRON_OPTIONS, methodRef) as
      { cronTime?: unknown; timeZone?: string } | undefined;
    jobRunRecorder.known.set(job, {
      job,
      cron: typeof options?.cronTime === 'string' ? options.cronTime : null,
      timeZone: options?.timeZone ?? null,
    });
    const tracked: JobMethod = function (this: unknown, ...args: unknown[]) {
      return jobRunRecorder.track(job, () =>
        Reflect.apply(methodRef, this, args),
      );
    };
    return wrap(this, tracked, instance);
  };
  installed = true;
  return true;
}

installJobRunHook();
