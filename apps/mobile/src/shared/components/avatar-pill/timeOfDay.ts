import { t } from '@/shared/i18n';

// With nothing new, the gap shows the time of day: the sun until 17:00, the
// sunset until 20:00 (around Maghrib in Kuwait), then the moon until 05:00
export function timeOfDayGlyph(hour: number) {
  if (hour >= 5 && hour < 17) return { icon: 'sun', label: t('avatarPill.goodMorning') } as const;
  if (hour >= 17 && hour < 20) {
    return { icon: 'sunset', label: t('avatarPill.goodEvening') } as const;
  }
  return { icon: 'moon', label: t('avatarPill.goodEvening') } as const;
}
