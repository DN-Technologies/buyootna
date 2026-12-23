import { reportSla, reportViewWhere } from './report-sla.rules';
import { ReportSlaService, slaEmail } from './report-sla.service';

const NOW = new Date('2026-12-22T12:00:00Z');
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000);

describe('reportSla', () => {
  it('places an open report against 12 / 20 / 24 hours', () => {
    const open = (h: number) =>
      reportSla(
        { status: 'PENDING', createdAt: hoursAgo(h), resolvedAt: null },
        NOW,
      ).state;
    expect(open(1)).toBe('ok');
    expect(open(11.9)).toBe('ok');
    expect(open(12)).toBe('warning');
    expect(open(20)).toBe('late');
    expect(open(23.9)).toBe('late');
    expect(open(24)).toBe('overdue');
  });

  it('says whether a closed report met the 24 hours, and gives the due time', () => {
    const made = hoursAgo(30);
    const met = reportSla(
      { status: 'RESOLVED', createdAt: made, resolvedAt: hoursAgo(7) },
      NOW,
    );
    expect(met).toEqual({
      dueAt: hoursAgo(6).toISOString(),
      hours: 23,
      state: 'met',
    });
    expect(
      reportSla(
        { status: 'DISMISSED', createdAt: made, resolvedAt: hoursAgo(1) },
        NOW,
      ).state,
    ).toBe('missed');
    // No resolvedAt on an old closed row: measured to now, never flattered
    expect(
      reportSla({ status: 'RESOLVED', createdAt: made, resolvedAt: null }, NOW)
        .state,
    ).toBe('missed');
  });

  it('turns each saved view into an open-reports filter', () => {
    expect(reportViewWhere('ALL', NOW)).toEqual({});
    expect(reportViewWhere('URGENT', NOW)).toEqual({
      status: 'PENDING',
      priority: 'URGENT',
    });
    expect(reportViewWhere('UNASSIGNED', NOW)).toEqual({
      status: 'PENDING',
      assignedAdminId: null,
    });
    expect(reportViewWhere('OLDER_12H', NOW)).toEqual({
      status: 'PENDING',
      createdAt: { lte: hoursAgo(12) },
    });
    expect(reportViewWhere('OVERDUE', NOW)).toEqual({
      status: 'PENDING',
      createdAt: { lte: hoursAgo(24) },
    });
  });
});

describe('slaEmail', () => {
  it('lists the reports, escapes their text, and caps the list at 50', () => {
    const reports = Array.from({ length: 52 }, (_, i) => ({
      id: `r${i}`,
      reportNumber: 100 + i,
      reason: i === 0 ? '<script>x</script>' : 'محتوى مسيء',
      createdAt: hoursAgo(21),
    }));
    const { subject, html } = slaEmail('escalate', reports, NOW);
    expect(subject).toContain('52');
    expect(subject).toContain('20 ساعة');
    expect(html).toContain('RP-100');
    expect(html).not.toContain('RP-151');
    expect(html).toContain('وبلاغات أخرى: 2');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).toContain('بقي 3 ساعة');
    expect(html).toContain('/reports?view=OLDER_12H');
    expect(slaEmail('warn', reports.slice(0, 1), NOW).html).toContain(
      '/reports?view=UNASSIGNED',
    );
  });
});

describe('ReportSlaService', () => {
  const setup = (opts: {
    warn?: object[];
    escalate?: object[];
    flagOn?: (userId: string) => boolean;
    mailOk?: boolean;
  }) => {
    const findMany = jest.fn((args: { where: Record<string, unknown> }) =>
      Promise.resolve(
        'assignedAdminId' in args.where
          ? (opts.warn ?? [])
          : (opts.escalate ?? []),
      ),
    );
    const prisma = {
      report: { findMany, updateMany: jest.fn().mockResolvedValue({}) },
      user: {
        findMany: jest.fn(
          (args: {
            where: {
              adminRoleAssignments: { some: { role: { key?: string } } };
            };
          }) =>
            Promise.resolve(
              args.where.adminRoleAssignments.some.role.key === 'owner'
                ? [{ id: 'owner', email: 'owner@t.local' }]
                : [
                    { id: 'mod', email: 'mod@t.local' },
                    { id: 'owner', email: 'owner@t.local' },
                  ],
            ),
        ),
      },
    };
    const mail = {
      sendMail: jest
        .fn<Promise<{ success: boolean }>, [{ to: string[] }]>()
        .mockResolvedValue({ success: opts.mailOk ?? true }),
    };
    const flags = {
      isEnabled: jest.fn((_key: string, userId: string) =>
        Promise.resolve(opts.flagOn ? opts.flagOn(userId) : true),
      ),
    };
    const service = new ReportSlaService(
      prisma as never,
      mail as never,
      flags as never,
    );
    return { service, prisma, mail, flags };
  };
  const report = (id: string, h: number) => ({
    id,
    reportNumber: 1,
    reason: 'x',
    createdAt: hoursAgo(h),
  });

  it('emails the reports team and the Owners once each, then marks the reports', async () => {
    const { service, prisma, mail } = setup({
      warn: [report('a', 13)],
      escalate: [report('a', 13), report('b', 21)],
    });
    await service.run(NOW);
    expect(mail.sendMail).toHaveBeenCalledTimes(2);
    expect(mail.sendMail.mock.calls[0][0].to).toEqual([
      'mod@t.local',
      'owner@t.local',
    ]);
    expect(mail.sendMail.mock.calls[1][0].to).toEqual(['owner@t.local']);
    expect(prisma.report.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['a'] } },
      data: { slaWarnedAt: NOW },
    });
    expect(prisma.report.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['a', 'b'] } },
      data: { slaEscalatedAt: NOW },
    });
    // Only reports not yet emailed are asked for
    const wheres = prisma.report.findMany.mock.calls.map(
      ([a]: [{ where: Record<string, unknown> }]) => a.where,
    );
    expect(wheres[0]).toMatchObject({
      slaWarnedAt: null,
      assignedAdminId: null,
    });
    expect(wheres[1]).toMatchObject({ slaEscalatedAt: null });
  });

  it('sends only to admins the flag is on for, and nothing (nor marks) when off', async () => {
    const testers = setup({
      warn: [report('a', 13)],
      flagOn: (id) => id === 'mod',
    });
    await testers.service.run(NOW);
    expect(testers.mail.sendMail.mock.calls[0][0].to).toEqual(['mod@t.local']);

    const off = setup({
      warn: [report('a', 13)],
      escalate: [report('a', 21)],
      flagOn: () => false,
    });
    await off.service.run(NOW);
    expect(off.mail.sendMail).not.toHaveBeenCalled();
    expect(off.prisma.report.updateMany).not.toHaveBeenCalled();
  });

  it('does not mark reports when the email failed, so the next run retries', async () => {
    const { service, prisma } = setup({
      escalate: [report('b', 21)],
      mailOk: false,
    });
    await service.run(NOW);
    expect(prisma.report.updateMany).not.toHaveBeenCalled();
  });

  it('runs one check at a time and never throws', async () => {
    const { service, prisma } = setup({});
    prisma.report.findMany.mockRejectedValueOnce(new Error('db down'));
    await expect(
      Promise.all([service.run(NOW), service.run(NOW)]),
    ).resolves.toBeDefined();
    expect(prisma.report.findMany).toHaveBeenCalledTimes(1);
  });
});
