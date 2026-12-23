import { api } from './api'

// GET /admin/analytics/growth, /retention, /retention/users
// (apps/api features/admin/analytics/growth)
export type GrowthIdentityType = 'INDIVIDUAL' | 'COMPANY' | 'OFFICE' | 'PROVIDER'
export type SignUpMethod = 'phone' | 'email' | 'google' | 'apple'
export type SuspendReason = 'temp_break' | 'not_using' | 'technical' | 'other'

export interface GrowthDay {
  day: string
  newAccounts: number
  newPersonas: Record<GrowthIdentityType, number>
  partialDay: boolean
}

export interface AdminGrowth {
  from: string
  to: string
  previousFrom: string
  previousTo: string
  timezone: 'Asia/Kuwait'
  excludedAccounts: number
  days: GrowthDay[]
  totals: {
    newAccounts: number
    previousNewAccounts: number
    changePct: number | null
    newPersonas: Record<GrowthIdentityType, number>
    signUpMethods: Record<SignUpMethod, number>
    suspensions: {
      started: number
      accounts: number
      reactivated: number
      timed: number
      reasons: Record<SuspendReason, number>
    }
  }
}

export type CohortCellState = 'final' | 'open' | 'incomplete' | 'future'

export interface CohortCell {
  n: number
  active: number | null
  share: number | null
  state: CohortCellState
}

export interface CohortRow {
  weekStart: string
  size: number
  cells: CohortCell[]
}

export interface LifecycleWeek {
  weekStart: string
  new: number
  returning: number
  resurrecting: number
  dormant: number
  complete: boolean
  partial: boolean
}

export interface AdminRetention {
  today: string
  timezone: 'Asia/Kuwait'
  weekStartsOn: 'saturday'
  historyStartsOn: string | null
  excludedAccounts: number
  cohorts: CohortRow[]
  average: (number | null)[]
  lifecycle: LifecycleWeek[]
}

export interface CohortUser {
  id: string
  name: string | null
  phone: string | null
  email: string | null
  createdDay: string
  lastActiveDay: string | null
}

export interface AdminCohortUsers {
  week: string
  n: number
  active: boolean
  total: number
  page: number
  pageSize: number
  users: CohortUser[]
}

export async function fetchAdminGrowth(params: { from?: string; to?: string }): Promise<AdminGrowth> {
  const res = await api.get<AdminGrowth>('/admin/analytics/growth', { params })
  return res.data
}

export async function fetchAdminRetention(): Promise<AdminRetention> {
  const res = await api.get<AdminRetention>('/admin/analytics/retention')
  return res.data
}

export async function fetchCohortUsers(params: {
  week: string
  n: number
  active: boolean
  page?: number
}): Promise<AdminCohortUsers> {
  const res = await api.get<AdminCohortUsers>('/admin/analytics/retention/users', { params })
  return res.data
}
