import { api } from './api'

// GET /admin/analytics/overview (apps/api features/admin/analytics/overview)
export type KpiKey = 'dau' | 'mau' | 'newAccounts' | 'listingsLive' | 'conversationsStarted' | 'revenue'
export type RevenueProduct = 'plan' | 'feature' | 'company' | 'other'

export interface OverviewKpi {
  key: KpiKey
  value: number | null
  previous: number | null
  changePct: number | null
  aggregate: 'mean' | 'last' | 'sum'
  unit: 'accounts' | 'ads' | 'chats' | 'kwd'
}

export interface AttentionItem {
  key: 'verifications.pending' | 'reports.waiting12h' | 'jobs.failed' | 'payments.failedToday' | 'alerts.open'
  count: number | null
  href: string | null
  pendingOn?: string
}

export interface LifecycleWeek {
  weekStart: string
  new: number
  returning: number
  resurrecting: number
  dormant: number
  complete: boolean
}

export interface AdminOverview {
  from: string
  to: string
  compareFrom: string | null
  compareTo: string | null
  timezone: 'Asia/Kuwait'
  weekStartsOn: 'SATURDAY'
  generatedAt: string
  rollup: { lastDay: string | null; missingDays: string[]; activityHistoryStartsOn: string | null }
  excludedAccounts: number
  attention: AttentionItem[]
  kpis: OverviewKpi[]
  activeUsers: { days: string[]; dau: (number | null)[]; dau7: (number | null)[] }
  revenueByProduct: { month: string; total: number; byProduct: Record<RevenueProduct, number> }[]
  lifecycle: LifecycleWeek[]
}

export async function fetchAdminOverview(params: {
  from?: string
  to?: string
  compare?: 'previous' | 'none'
}): Promise<AdminOverview> {
  const res = await api.get<AdminOverview>('/admin/analytics/overview', { params })
  return res.data
}
