import { t } from '@/shared/i18n';


// Formats an ISO timestamp as a short Arabic relative time string, e.g. "منذ ساعة".
export function formatTimeAgo(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const seconds = Math.max(0, (Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return t('الآن');

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return t('منذ {{count}} دقيقة', { count: minutes });

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('منذ {{count}} ساعة', { count: hours });

  const days = Math.floor(hours / 24);
  if (days < 30) return t('منذ {{count}} يوم', { count: days });

  const months = Math.floor(days / 30);
  if (months < 12) return t('منذ {{count}} شهر', { count: months });

  const years = Math.floor(months / 12);
  return t('منذ {{count}} سنة', { count: years });
}
