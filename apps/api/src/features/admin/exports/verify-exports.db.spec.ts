/**
 * Export jobs against a REAL Postgres, with an in-memory stand-in for S3:
 * ask → built in the background → 15-minute link for the one who asked
 * → file deleted after 24 hours; the 50,000-row cap; a public bucket
 * prefix deletes the file and fails the job; flag, permission and the
 * 3-at-once limit; every request and link in the audit log. Gated behind
 * VERIFY_EXPORTS_DB; THROWAWAY database only (it truncates):
 *
 *   VERIFY_EXPORTS_DB=postgresql://postgres:test@127.0.0.1:55549/admexp \
 *     pnpm --filter api test -- --runTestsByPath src/features/admin/exports/verify-exports.db.spec.ts
 */
import { PrismaService } from '../../../core/prisma/prisma.service';
import { AdminAccessService } from '../access/admin-access.service';
import { AdminAuditLogService } from '../services/audit/admin-audit-log.service';
import { AdminExportJobsService } from './admin-export-jobs.service';
import { AdminExportWorkerService } from './admin-export-worker.service';
import { EXPORT_JOB_MAX_ROWS } from './export-datasets';

const DB_URL = process.env.VERIFY_EXPORTS_DB;
const describeIfDb = DB_URL ? describe : describe.skip;
jest.setTimeout(120_000);

const OWNER = 'a2000000-0000-4000-8000-000000000001';
const SUPPORT = 'a2000000-0000-4000-8000-000000000002';
const HOUR = 3600_000;

class FakeStorage {
  files = new Map<string, Buffer>();
  isPublic = false;
  n = 0;
  uploadPrivate(body: Buffer, folder: string, ext: string): Promise<string> {
    const key = `${folder}/${++this.n}${ext}`;
    this.files.set(key, body);
    return Promise.resolve(key);
  }
  isPubliclyReadable(): Promise<boolean> {
    return Promise.resolve(this.isPublic);
  }
  deleteKey(key: string): Promise<void> {
    this.files.delete(key);
    return Promise.resolve();
  }
  signedUrl(key: string, seconds: number, name: string): Promise<string> {
    return Promise.resolve(
      `https://s3.test/${key}?expires=${seconds}&name=${name}`,
    );
  }
}

describeIfDb('export jobs (real Postgres)', () => {
  let prisma: PrismaService;
  let jobs: AdminExportJobsService;
  let worker: AdminExportWorkerService;
  const storage = new FakeStorage();
  let flagOn = true;
  let users: { id: string; name: string; email: string }[] = [];
  let usersTotal: number | null = null;
  const started = new Date();

  beforeAll(async () => {
    process.env.DATABASE_URL = DB_URL;
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRawUnsafe(`TRUNCATE "AdminExportJob", "User" CASCADE`);
    const owner = await prisma.adminRole.findUniqueOrThrow({
      where: { key: 'owner' },
    });
    const support = await prisma.adminRole.findUniqueOrThrow({
      where: { key: 'support' },
    });
    await prisma.user.createMany({
      data: [
        {
          id: OWNER,
          password: 'x',
          isAdmin: true,
          email: 'owner@t.local',
          name: 'Owner',
        },
        {
          id: SUPPORT,
          password: 'x',
          isAdmin: true,
          email: 'support@t.local',
          name: 'Support',
        },
      ],
    });
    await prisma.adminRoleAssignment.createMany({
      data: [
        { userId: OWNER, roleId: owner.id },
        { userId: SUPPORT, roleId: support.id },
      ],
    });
    const audit = new AdminAuditLogService(prisma);
    const admin = {
      getUsers: (f: { page: number; limit: number }) =>
        Promise.resolve({
          data: users.slice((f.page - 1) * f.limit, f.page * f.limit),
          meta: { total: usersTotal ?? users.length },
        }),
    };
    worker = new AdminExportWorkerService(
      prisma,
      storage as never,
      admin as never,
      audit,
    );
    jobs = new AdminExportJobsService(
      prisma,
      storage as never,
      { isEnabled: () => Promise.resolve(flagOn) } as never,
      new AdminAccessService(prisma, audit),
      audit,
      worker,
    );
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  const settle = () => worker.run();

  it('builds a users CSV in the background and gives its asker a link', async () => {
    users = Array.from({ length: 2500 }, (_, i) => ({
      id: `u${i}`,
      name: i === 0 ? '=cmd|calc' : `عميل ${i}`,
      email: `c${i}@t.local`,
    }));
    const asked = await jobs.request(OWNER, 'users', {
      search: 'عميل',
      page: 9,
    });
    expect(asked).toMatchObject({
      status: 'PENDING',
      mine: true,
      canDownload: false,
    });
    await settle();

    const job = await prisma.adminExportJob.findUniqueOrThrow({
      where: { id: asked.id },
    });
    expect(job).toMatchObject({
      status: 'READY',
      rowCount: 2500,
      filters: { search: 'عميل' },
    });
    const csv = storage.files.get(job.s3Key!)!.toString('utf8');
    expect(csv.split('\r\n')).toHaveLength(2501);
    expect(csv).toContain(`"'=cmd|calc"`);
    expect(job.expiresAt!.getTime() - job.finishedAt!.getTime()).toBe(
      24 * HOUR,
    );

    const { url } = await jobs.link(OWNER, job.id);
    expect(url).toMatch(
      /expires=900&name=buyootna-users-\d{4}-\d{2}-\d{2}\.csv/,
    );
    await expect(jobs.link(SUPPORT, job.id)).rejects.toThrow(
      'يحمّل الملف من طلبه فقط',
    );

    const history = await jobs.list(OWNER, {});
    expect(history.data[0]).toMatchObject({
      id: job.id,
      downloadCount: 1,
      canDownload: true,
      requestedBy: { name: 'Owner' },
    });
  });

  it('deletes the file after 24 hours; the link is then gone', async () => {
    const [job] = await prisma.adminExportJob.findMany({
      where: { status: 'READY' },
    });
    await worker.run(new Date(job.expiresAt!.getTime() + 1000));
    const after = await prisma.adminExportJob.findUniqueOrThrow({
      where: { id: job.id },
    });
    expect(after).toMatchObject({ status: 'EXPIRED', s3Key: null });
    expect(storage.files.size).toBe(0);
    await expect(jobs.link(OWNER, job.id)).rejects.toThrow('الملف غير متاح');
  });

  it('refuses more than the cap instead of cutting it', async () => {
    usersTotal = EXPORT_JOB_MAX_ROWS + 1;
    const asked = await jobs.request(OWNER, 'users', {});
    await settle();
    usersTotal = null;
    const job = await prisma.adminExportJob.findUniqueOrThrow({
      where: { id: asked.id },
    });
    expect(job.status).toBe('FAILED');
    expect(job.error).toContain('ضيّق التصفية');
  });

  it('fails and deletes the file when the prefix would be public', async () => {
    storage.isPublic = true;
    const asked = await jobs.request(OWNER, 'audit', {});
    await settle();
    storage.isPublic = false;
    const job = await prisma.adminExportJob.findUniqueOrThrow({
      where: { id: asked.id },
    });
    expect(job.status).toBe('FAILED');
    expect(job.error).toContain('exports/*');
    expect(storage.files.size).toBe(0);
  });

  it('exports the audit log up to the moment it was asked for', async () => {
    const asked = await jobs.request(OWNER, 'audit', {
      action: 'EXPORT_REQUESTED',
      // Earlier runs of this spec stay in the append-only log
      from: started.toISOString(),
    });
    await settle();
    const job = await prisma.adminExportJob.findUniqueOrThrow({
      where: { id: asked.id },
    });
    expect(job.status).toBe('READY');
    // The four requests so far, this one included (it's written with the job)
    expect(job.rowCount).toBe(4);
    const csv = storage.files.get(job.s3Key!)!.toString('utf8');
    expect(csv).toContain('"EXPORT_REQUESTED"');
    expect(csv).not.toContain('metadata');
  });

  it('needs the flag, the dataset permission, and at most 3 at once', async () => {
    flagOn = false;
    await expect(jobs.request(OWNER, 'users', {})).rejects.toThrow('غير مفعّل');
    flagOn = true;
    // Support may view users but not export them, nor read the audit log
    await expect(jobs.request(SUPPORT, 'users', {})).rejects.toThrow(
      'لا تملك صلاحية',
    );
    await expect(jobs.list(SUPPORT, { all: true })).rejects.toThrow(
      'لا تملك صلاحية',
    );
    await expect(jobs.request(OWNER, 'users', { nope: 1 })).rejects.toThrow();

    // Three waiting (no worker run in between), the fourth refused
    const paused = jest.spyOn(worker, 'run').mockResolvedValue(0);
    for (let i = 0; i < 3; i++) await jobs.request(OWNER, 'users', {});
    await expect(jobs.request(OWNER, 'users', {})).rejects.toThrow(
      'قيد الإعداد',
    );
    paused.mockRestore();
  });

  it('marks a job cut off by a restart as failed', async () => {
    await prisma.adminExportJob.updateMany({
      where: { status: 'PENDING' },
      data: { status: 'RUNNING', startedAt: new Date(Date.now() - 2 * HOUR) },
    });
    await worker.run();
    expect(
      await prisma.adminExportJob.count({ where: { status: 'RUNNING' } }),
    ).toBe(0);
    expect(
      await prisma.adminExportJob.count({
        where: { error: { contains: 'أُعيد تشغيل الخادم' } },
      }),
    ).toBe(3);
  });

  it('records every request and every link in the audit log', async () => {
    const rows = await prisma.adminAuditEvent.findMany({
      where: {
        action: { in: ['EXPORT_REQUESTED', 'EXPORT_DOWNLOADED'] },
        at: { gte: started },
      },
      orderBy: { seq: 'asc' },
    });
    const count = (a: string) => rows.filter((r) => r.action === a).length;
    expect(count('EXPORT_REQUESTED')).toBe(7);
    expect(count('EXPORT_DOWNLOADED')).toBe(1);
    expect(rows[0].metadata).toMatchObject({
      dataset: 'users',
      filters: { search: 'عميل' },
    });
  });
});
