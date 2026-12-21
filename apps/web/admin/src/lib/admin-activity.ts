import { api } from './api'

// GET /admin/analytics/activity (apps/api features/admin/analytics)
export interface ActivityUnitDay {
  dau: number | null
  wau: number | null
  mau: number | null
  stickiness: number | null
  new: number | null
  returning: number | null
}

export interface ActivityDayPoint {
  day: string
  hasData: boolean
  partialDay: boolean
  wauComplete: boolean
  mauComplete: boolean
  accounts: ActivityUnitDay
  personas: ActivityUnitDay & {
    byType: Record<'INDIVIDUAL' | 'COMPANY' | 'OFFICE' | 'PROVIDER', number> | null
  }
}

export interface AdminActivity {
  from: string
  to: string
  timezone: 'Asia/Kuwait'
  historyStartsOn: string | null
  excludesAdmins: true
  days: ActivityDayPoint[]
}

export async function fetchAdminActivity(params: {
  from?: string
  to?: string
}): Promise<AdminActivity> {
  const res = await api.get<AdminActivity>('/admin/analytics/activity', { params })
  return res.data
}

/** Today in Kuwait (UTC+3, no daylight saving) as YYYY-MM-DD. */
export function kuwaitToday(now = new Date()): string {
  return new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

export function shiftDay(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10)
}
