import { Injectable } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  Cron,
  Interval,
  ScheduleModule,
  SchedulerRegistry,
} from '@nestjs/schedule';
import { JobRunSink, installJobRunHook, jobRunRecorder } from './job-run.hook';

@Injectable()
class DemoJobs {
  intervalRuns = 0;

  @Cron('*/5 * * * *', { name: 'demo-ok', timeZone: 'Asia/Kuwait' })
  countThings(): number {
    return 3;
  }

  @Cron('0 3 * * *', { name: 'demo-fail' })
  async breakThings(): Promise<void> {
    await Promise.resolve();
    throw new Error('boom');
  }

  @Interval('demo-interval', 3_600_000)
  tick() {
    this.intervalRuns++;
  }
}

describe('job-run hook', () => {
  const calls: { kind: string; job: string; result?: unknown }[] = [];
  const sink: JobRunSink = {
    started: (job) => {
      calls.push({ kind: 'started', job });
      return Promise.resolve('run-1');
    },
    finished: (_id, job, _at, result) => {
      calls.push({ kind: 'finished', job, result });
      return Promise.resolve();
    },
  };

  afterEach(() => {
    jobRunRecorder.sink = null;
    calls.length = 0;
  });

  it('is installed on the current @nestjs/schedule', () => {
    expect(installJobRunHook()).toBe(true);
  });

  it('records each @Cron run with its outcome, and leaves intervals alone', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ScheduleModule.forRoot()],
      providers: [DemoJobs],
    }).compile();
    const app = moduleRef.createNestApplication();
    await app.init();
    try {
      jobRunRecorder.sink = sink;
      const registry = app.get(SchedulerRegistry);
      await registry.getCronJob('demo-ok').fireOnTick();
      await registry.getCronJob('demo-fail').fireOnTick();
      // the failing job's promise settles after fireOnTick returns
      await new Promise((r) => setTimeout(r, 20));

      // Each job's start then finish; the two jobs may interleave
      const byJob = (job: string) => calls.filter((c) => c.job === job);
      expect([
        ...byJob('DemoJobs.countThings'),
        ...byJob('DemoJobs.breakThings'),
      ]).toEqual([
        { kind: 'started', job: 'DemoJobs.countThings' },
        {
          kind: 'finished',
          job: 'DemoJobs.countThings',
          result: { ok: true, rowsAffected: 3 },
        },
        { kind: 'started', job: 'DemoJobs.breakThings' },
        {
          kind: 'finished',
          job: 'DemoJobs.breakThings',
          result: { ok: false, error: new Error('boom') },
        },
      ]);
      expect(jobRunRecorder.known.get('DemoJobs.countThings')).toEqual({
        job: 'DemoJobs.countThings',
        cron: '*/5 * * * *',
        timeZone: 'Asia/Kuwait',
      });
      expect([...jobRunRecorder.known.keys()]).not.toContain('DemoJobs.tick');
    } finally {
      await app.close();
    }
  });

  it('still runs the job when recording fails', async () => {
    jobRunRecorder.sink = {
      started: () => Promise.reject(new Error('db down')),
      finished: () => Promise.reject(new Error('db down')),
    };
    await expect(jobRunRecorder.track('x', () => 7)).resolves.toBe(7);
    await expect(
      jobRunRecorder.track('x', () => {
        throw new Error('job broke');
      }),
    ).rejects.toThrow('job broke');
  });
});
