import {
  ALERT_RULES,
  ALERT_RULE_KEYS,
  Firing,
  effectiveThreshold,
  isDue,
  reconcile,
  ruleDef,
} from './alert-rules';
import { alertsEmail, eventLine } from './alerts-email';

const f = (subject = '', value: number | null = 1): Firing => ({
  subject,
  value,
  detail: null,
});

describe('alert rules', () => {
  it('has one definition per key, and only payment failures unavailable', () => {
    expect(ALERT_RULES.map((r) => r.key)).toEqual([...ALERT_RULE_KEYS]);
    expect(ALERT_RULES.filter((r) => !r.available).map((r) => r.key)).toEqual([
      'payment_failures',
    ]);
  });

  it('opens new problems, refreshes open ones and closes cleared ones', () => {
    const open = [
      { id: 'a', ruleKey: 'job_failed_twice', subject: 'A.run' },
      { id: 'b', ruleKey: 'job_failed_twice', subject: 'B.run' },
      { id: 'c', ruleKey: 'reports_overdue', subject: '' },
    ];
    const plan = reconcile(
      open,
      new Map([
        ['job_failed_twice', [f('B.run', 3), f('C.run'), f('C.run')]],
        ['reports_overdue', []],
      ]),
    );
    expect(plan.create).toEqual([
      { ruleKey: 'job_failed_twice', subject: 'C.run', value: 1, detail: null },
    ]);
    expect(plan.update).toEqual([{ id: 'b', firing: f('B.run', 3) }]);
    expect(plan.resolve.sort()).toEqual(['a', 'c']);
  });

  it('leaves a rule that was not checked alone', () => {
    const plan = reconcile(
      [{ id: 'x', ruleKey: 'audit_chain_break', subject: '' }],
      new Map([['audit_chain_break', null]]),
    );
    expect(plan).toEqual({ create: [], update: [], resolve: [] });
  });

  it('checks the hourly rule once an hour and every 5-minute rule each run', () => {
    const audit = ruleDef('audit_chain_break')!;
    const reports = ruleDef('reports_overdue')!;
    const t = new Date('2026-12-23T10:00:00Z');
    const later = (m: number) => new Date(t.getTime() + m * 60_000);
    expect(isDue(audit, t, undefined)).toBe(true);
    expect(isDue(audit, later(30), t)).toBe(false);
    expect(isDue(audit, later(55), t)).toBe(true);
    expect(isDue(reports, later(5), later(4))).toBe(true);
  });

  it("uses the admin's threshold, else the default", () => {
    const r = ruleDef('errors_5xx')!;
    expect(effectiveThreshold(r, null)).toBe(2);
    expect(effectiveThreshold(r, 5)).toBe(5);
  });
});

describe('alerts email', () => {
  const now = new Date('2026-12-23T10:00:00Z');

  it('writes one line per event and escapes what the data holds', () => {
    const { subject, html } = alertsEmail(
      [
        {
          ruleKey: 'job_failed_twice',
          subject: 'X.run',
          value: 2,
          detail: { lastError: '<script>boom</script>' },
          firedAt: now,
        },
        {
          ruleKey: 'reports_overdue',
          subject: '',
          value: 3,
          detail: { reports: ['RP-1', 'RP-2'], oldestHours: 26 },
          firedAt: now,
        },
      ],
      now,
    );
    expect(subject).toBe('تنبيهات جديدة: 2');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('3 بلاغ مفتوح، أقدمها منذ 26 ساعة (RP-1، RP-2)');
    expect(html).toContain('/alerts');
  });

  it('names the rule in the subject for one event', () => {
    const e = {
      ruleKey: 'errors_5xx',
      subject: '',
      value: 4.5,
      detail: { requests: 200, minutes: 10 },
      firedAt: now,
    };
    expect(alertsEmail([e], now).subject).toBe('تنبيه: أخطاء الخادم (5xx)');
    expect(eventLine(e)).toBe('أخطاء الخادم 4.5% من 200 طلب في آخر 10 دقائق');
  });
});
