import { ruleDef } from './alert-rules';

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ] ?? c,
  );

export interface EmailedEvent {
  ruleKey: string;
  subject: string;
  value: number | null;
  detail: unknown;
  firedAt: Date;
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');
// A number or string from the event's detail, else the fallback
const txt = (v: unknown, fallback: string) =>
  typeof v === 'number' || typeof v === 'string' ? String(v) : fallback;

/** One line per event, in Arabic. */
export function eventLine(e: EmailedEvent): string {
  const d =
    e.detail && typeof e.detail === 'object'
      ? (e.detail as Record<string, unknown>)
      : {};
  switch (e.ruleKey) {
    case 'reports_overdue': {
      const list = Array.isArray(d.reports)
        ? d.reports.map(str).join('، ')
        : '';
      return `${e.value ?? 0} بلاغ مفتوح، أقدمها منذ ${txt(d.oldestHours, '?')} ساعة${list ? ` (${list})` : ''}`;
    }
    case 'job_failed_twice':
      return `المهمة ${e.subject} فشلت ${e.value ?? 2} مرات متتالية${d.lastError ? `: ${str(d.lastError)}` : ''}`;
    case 'errors_5xx':
      return `أخطاء الخادم ${e.value ?? 0}% من ${txt(d.requests, '?')} طلب في آخر ${txt(d.minutes, '10')} دقائق`;
    case 'signups_zero':
      return `لا حسابات جديدة منذ ${txt(d.hours, '24')} ساعة`;
    case 'audit_chain_break':
      return `سجل العمليات منقطع عند السطر ${str(d.firstBrokenSeq) || '?'}`;
    default:
      return ruleDef(e.ruleKey)?.title ?? e.ruleKey;
  }
}

export function alertsEmail(
  events: EmailedEvent[],
  now: Date,
): { subject: string; html: string } {
  const adminUrl =
    process.env.ADMIN_PANEL_URL ?? 'https://admin.buyootna.cloud';
  const rows = events
    .map(
      (e) =>
        `<li><b>${escapeHtml(ruleDef(e.ruleKey)?.title ?? e.ruleKey)}</b>: ${escapeHtml(eventLine(e))}</li>`,
    )
    .join('');
  const subject =
    events.length === 1
      ? `تنبيه: ${ruleDef(events[0].ruleKey)?.title ?? events[0].ruleKey}`
      : `تنبيهات جديدة: ${events.length}`;
  return {
    subject,
    html: `<div dir="rtl" style="font-family:sans-serif">
  <p>تنبيهات جديدة في بيوتنا (${now.toLocaleString('en-GB', { timeZone: 'Asia/Kuwait', hour12: false })} بتوقيت الكويت):</p>
  <ul>${rows}</ul>
  <p><a href="${adminUrl}/alerts">فتح التنبيهات في لوحة الإدارة</a></p>
</div>`,
  };
}
