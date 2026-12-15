// مواعيد العمل as the app saves them (apps/mobile/src/shared/utils/workingHours.ts)
export interface WorkingDay {
  // Sunday (0) to Saturday (6)
  day: number
  open: boolean
  // 24h "HH:mm"
  ranges: { from: string; to: string }[]
}

const DAY_NAMES = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
]

/** "13:30" → "1:30 م" */
function formatTime(hhmm: string): string {
  const [hours, minutes] = hhmm.split(':').map(Number)
  const hour = hours % 12 === 0 ? 12 : hours % 12
  return `${hour}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'ص' : 'م'}`
}

/**
 * The week in as few lines as it takes, neighbouring days with the same
 * hours together: "الأحد - الخميس: 9:00 ص - 5:00 م", "الجمعة - السبت: مغلق".
 * Empty when no hours are set.
 */
export function summarizeWeek(
  saved: unknown,
): { days: string; hours: string }[] {
  if (!Array.isArray(saved) || saved.length === 0) return []
  const week = DAY_NAMES.map((name, day) => {
    const item = (saved as WorkingDay[]).find((entry) => entry?.day === day)
    const hours =
      item?.open && item.ranges?.length
        ? [...item.ranges]
            .sort((a, b) => a.from.localeCompare(b.from))
            .map((r) => `${formatTime(r.from)} - ${formatTime(r.to)}`)
            .join('، ')
        : 'مغلق'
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
