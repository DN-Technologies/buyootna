import type { ChatProposal, OfferPeriod } from '@/shared/api/chat.service';
import { t } from '@/shared/i18n';
import { formatMessageTime } from '@/shared/utils/chatDate';
import { formatNumber } from '@/shared/utils/formatNumber';

const WEEKDAYS = [
  t('الأحد'),
  t('الإثنين'),
  t('الثلاثاء'),
  t('الأربعاء'),
  t('الخميس'),
  t('الجمعة'),
  t('السبت'),
];

/** "الخميس 15/10" on this device. */
export function formatDayShort(date: Date): string {
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()}/${date.getMonth() + 1}`;
}

/** "الخميس 15/10 · 4:30 م" on this device. */
export function formatAppointment(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${formatDayShort(date)} · ${formatMessageTime(iso)}`;
}

export const OFFER_PERIOD_LABELS: Record<OfferPeriod, string> = {
  TOTAL: t('إجمالي'),
  MONTHLY: t('شهري'),
  YEARLY: t('سنوي'),
};

/** "250,000 د.ك / شهرياً". */
export function formatOffer(amount?: number | null, period?: OfferPeriod | null) {
  if (amount == null) return '';
  const suffix =
    period === 'MONTHLY' ? t(' / شهرياً') : period === 'YEARLY' ? t(' / سنوياً') : '';
  return t('{{amount}} د.ك', { amount: formatNumber(amount) }) + suffix;
}

/** "📅 موعد معاينة: الخميس 15/10 · 4:30 م" / "💰 عرض سعر: 250,000 د.ك". */
export function proposalPreview(p?: ChatProposal | null, type?: string): string {
  const kind = p?.kind ?? type;
  if (kind === 'APPOINTMENT') {
    const when = formatAppointment(p?.scheduledAt);
    return when ? t('📅 موعد معاينة: {{when}}', { when }) : t('📅 موعد معاينة');
  }
  const amount = formatOffer(p?.amount, p?.period);
  return amount ? t('💰 عرض سعر: {{amount}}', { amount }) : t('💰 عرض سعر');
}

export const PROPOSAL_STATUS_LABELS: Record<ChatProposal['status'], string> = {
  PENDING: t('بانتظار الرد'),
  ACCEPTED: t('مقبول'),
  DECLINED: t('مرفوض'),
  COUNTERED: t('تم الرد بعرض مقابل'),
  CANCELLED: t('ملغي'),
};

/** Maps app links for a pin. */
export function mapLinks(lat: number, lng: number, label?: string | null) {
  const q = encodeURIComponent(label || `${lat},${lng}`);
  return {
    apple: `http://maps.apple.com/?ll=${lat},${lng}&q=${q}`,
    google: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
  };
}
