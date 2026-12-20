import { t } from '@/shared/i18n';
import { formatTimeAgo } from '@/shared/utils/helpers/time';

// Real activity / response-speed signals from the API (IdentityStatsService)
export interface IdentityPresence {
  isOnline: boolean;
  lastSeenAt: string | null;
}

export interface ResponseTime {
  medianSeconds: number;
  sampleSize: number;
}

// Past this, "last seen" says nothing useful, so the badge is hidden
const LAST_SEEN_MAX_DAYS = 7;

/**
 * The activity badge: "نشط الآن" while the app is open, "نشط منذ X" for up
 * to a week, then nothing (so a quiet account doesn't look abandoned).
 */
export function formatPresence(
  presence?: IdentityPresence | null,
): { label: string; isOnline: boolean } | null {
  if (!presence) return null;
  if (presence.isOnline) return { label: t('profile.presence.activeNow'), isOnline: true };
  if (!presence.lastSeenAt) return null;

  const seenAt = new Date(presence.lastSeenAt).getTime();
  if (Number.isNaN(seenAt)) return null;
  if (Date.now() - seenAt > LAST_SEEN_MAX_DAYS * 24 * 60 * 60 * 1000) {
    return null;
  }
  // Under a minute (formatTimeAgo's «الآن») reads «نشط الآن»; by the time,
  // not the words, which change with the language
  if (Date.now() - seenAt < 60 * 1000) return { label: t('profile.presence.activeNow'), isOnline: false };
  // formatTimeAgo -> "منذ 3 ساعة"
  return { label: t('profile.presence.activeAgo', { ago: formatTimeAgo(presence.lastSeenAt) }), isOnline: false };
}

/** Median reply time as a stable bucket, or null when there's too little data. */
export function formatResponseTime(rt?: ResponseTime | null): string | null {
  if (!rt) return null;
  const minutes = rt.medianSeconds / 60;
  if (minutes < 15) return t('profile.responseTime.withinMinutes');
  if (minutes < 60) return t('profile.responseTime.withinHour');
  if (minutes < 6 * 60) return t('profile.responseTime.withinHours');
  if (minutes < 24 * 60) return t('profile.responseTime.withinDay');
  return t('profile.responseTime.moreThanDay');
}
