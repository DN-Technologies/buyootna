import type { Locale } from '@/i18n/config'

// Working hours as the app saves them (apps/mobile/src/shared/utils/workingHours.ts)
export interface WorkingDay {
  // Sunday (0) to Saturday (6)
  day: number
  open: boolean
  // 24h "HH:mm"
  ranges: { from: string; to: string }[]
}

const DAY_NAMES: Record<Locale, string[]> = {
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  en: [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ],
}

const WORDS: Record<
  Locale,
  { am: string; pm: string; closed: string; and: string }
> = {
  ar: { am: 'ص', pm: 'م', closed: 'مغلق', and: '، ' },
  en: { am: 'AM', pm: 'PM', closed: 'Closed', and: ', ' },
}

/** "13:30" → "1:30 م" ("1:30 PM") */
function formatTime(hhmm: string, locale: Locale): string {
  const [hours, minutes] = hhmm.split(':').map(Number)
  const hour = hours % 12 === 0 ? 12 : hours % 12
  const half = hours < 12 ? WORDS[locale].am : WORDS[locale].pm
  return `${hour}:${String(minutes).padStart(2, '0')} ${half}`
}

/**
 * The week in as few lines as it takes, neighbouring days with the same
 * hours together: "الأحد - الخميس: 9:00 ص - 5:00 م", "الجمعة - السبت: مغلق"
 * ("Sunday - Thursday: 9:00 AM - 5:00 PM"). Empty when no hours are set.
 */
export function summarizeWeek(
  saved: unknown,
  locale: Locale = 'ar',
): { days: string; hours: string }[] {
  if (!Array.isArray(saved) || saved.length === 0) return []
  const words = WORDS[locale]
  const week = DAY_NAMES[locale].map((name, day) => {
    const item = (saved as WorkingDay[]).find((entry) => entry?.day === day)
    const hours =
      item?.open && item.ranges?.length
        ? [...item.ranges]
            .sort((a, b) => a.from.localeCompare(b.from))
            .map(
              (r) =>
                `${formatTime(r.from, locale)} - ${formatTime(r.to, locale)}`,
            )
            .join(words.and)
        : words.closed
    return { name, hours }
  })
  const lines: { first: string; last: string; hours: string }[] = []
  for (const { name, hours } of week) {
    const line = lines.at(-1)
    if (line && line.hours === hours) line.last = name
    else lines.push({ first: name, last: name, hours })
  }
  return lines.map(({ first, last, hours }) => ({
    days: first === last ? first : `${first} - ${last}`,
    hours,
  }))
}
