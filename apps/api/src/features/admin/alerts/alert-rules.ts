/**
 * The Alert Centre's rules (super-admin plan P2-6, F9). Defined here; the
 * table AdminAlertRule only holds an admin's on/off and threshold.
 */

export const ALERTS_FLAG = 'admin-v2-alerts';

export const ALERT_RULE_KEYS = [
  'reports_overdue',
  'job_failed_twice',
  'errors_5xx',
  'signups_zero',
  'audit_chain_break',
  'payment_failures',
] as const;

export type AlertRuleKey = (typeof ALERT_RULE_KEYS)[number];

export interface AlertRuleDef {
  key: AlertRuleKey;
  title: string;
  description: string;
  // What the threshold means; null = the rule has none
  thresholdLabel: string | null;
  defaultThreshold: number | null;
  minThreshold: number | null;
  maxThreshold: number | null;
  // Checked on every run (5 minutes) or once an hour
  everyMinutes: 5 | 60;
  // false = can't be measured yet; listed, never evaluated
  available: boolean;
  unavailableReason?: string;
}

// Below this many requests in the window the 5xx share means nothing
export const ERRORS_5XX_MIN_REQUESTS = 50;
export const ERRORS_5XX_WINDOW_MINUTES = 10;

export const ALERT_RULES: readonly AlertRuleDef[] = [
  {
    key: 'reports_overdue',
    title: 'بلاغات مفتوحة منذ وقت طويل',
    description:
      'بلاغ ما زال قيد المراجعة بعد عدد الساعات المحدد (الوعد 24 ساعة).',
    thresholdLabel: 'ساعات',
    defaultThreshold: 20,
    minThreshold: 1,
    maxThreshold: 168,
    everyMinutes: 5,
    available: true,
  },
  {
    key: 'job_failed_twice',
    title: 'مهمة مجدولة فشلت مرات متتالية',
    description: 'آخر تشغيلات المهمة كلها فشلت (حسب العدد المحدد).',
    thresholdLabel: 'مرات متتالية',
    defaultThreshold: 2,
    minThreshold: 1,
    maxThreshold: 10,
    everyMinutes: 5,
    available: true,
  },
  {
    key: 'errors_5xx',
    title: 'أخطاء الخادم (5xx)',
    description: `نسبة أخطاء الخادم من كل الطلبات في آخر ${ERRORS_5XX_WINDOW_MINUTES} دقائق، إذا كانت الطلبات ${ERRORS_5XX_MIN_REQUESTS} أو أكثر.`,
    thresholdLabel: '% من الطلبات',
    defaultThreshold: 2,
    minThreshold: 0.1,
    maxThreshold: 100,
    everyMinutes: 5,
    available: true,
  },
  {
    key: 'signups_zero',
    title: 'لا تسجيلات جديدة',
    description: 'لم يُنشأ أي حساب جديد (غير داخلي) خلال عدد الساعات المحدد.',
    thresholdLabel: 'ساعات',
    defaultThreshold: 24,
    minThreshold: 1,
    maxThreshold: 168,
    everyMinutes: 5,
    available: true,
  },
  {
    key: 'audit_chain_break',
    title: 'انقطاع في سجل العمليات',
    description:
      'فحص سلسلة سجل العمليات وجد سطراً عُدِّل أو حُذف. يُفحص مرة كل ساعة.',
    thresholdLabel: null,
    defaultThreshold: null,
    minThreshold: null,
    maxThreshold: null,
    everyMinutes: 60,
    available: true,
  },
  {
    key: 'payment_failures',
    title: 'فشل الدفع',
    description: 'أكثر من 30% من محاولات الدفع فشلت في ساعة.',
    thresholdLabel: '% من المحاولات',
    defaultThreshold: 30,
    minThreshold: 1,
    maxThreshold: 100,
    everyMinutes: 5,
    available: false,
    unavailableReason: 'محاولات الدفع لا تُسجَّل بعد (خطوة تتبع المدفوعات).',
  },
];

export const ruleDef = (key: string): AlertRuleDef | undefined =>
  ALERT_RULES.find((r) => r.key === key);

/** What one rule sees as wrong right now; subject '' when it is one thing. */
export interface Firing {
  subject: string;
  value: number | null;
  detail: Record<string, unknown> | null;
}

export interface OpenEvent {
  id: string;
  ruleKey: string;
  subject: string;
}

export interface ReconcilePlan {
  create: (Firing & { ruleKey: string })[];
  // Still firing: refresh lastSeenAt and value
  update: { id: string; firing: Firing }[];
  resolve: string[];
}

/**
 * Compares what is open with what fires now, per rule. A rule whose
 * result is null wasn't checked this run (not due, or its check failed):
 * its open events stay as they are.
 */
export function reconcile(
  open: OpenEvent[],
  results: Map<string, Firing[] | null>,
): ReconcilePlan {
  const plan: ReconcilePlan = { create: [], update: [], resolve: [] };
  for (const [ruleKey, firing] of results) {
    if (firing === null) continue;
    const openForRule = open.filter((e) => e.ruleKey === ruleKey);
    const seen = new Set<string>();
    for (const f of firing) {
      if (seen.has(f.subject)) continue;
      seen.add(f.subject);
      const existing = openForRule.find((e) => e.subject === f.subject);
      if (existing) plan.update.push({ id: existing.id, firing: f });
      else plan.create.push({ ruleKey, ...f });
    }
    for (const e of openForRule)
      if (!seen.has(e.subject)) plan.resolve.push(e.id);
  }
  return plan;
}

/** Hourly rules run on the first run of each hour, or the first after a start. */
export function isDue(
  rule: AlertRuleDef,
  now: Date,
  lastCheckedAt: Date | undefined,
): boolean {
  if (rule.everyMinutes === 5 || !lastCheckedAt) return true;
  return now.getTime() - lastCheckedAt.getTime() >= 55 * 60_000;
}

/** The threshold to use: the admin's, else the default. */
export function effectiveThreshold(
  rule: AlertRuleDef,
  override: number | null | undefined,
): number | null {
  return override ?? rule.defaultThreshold;
}
