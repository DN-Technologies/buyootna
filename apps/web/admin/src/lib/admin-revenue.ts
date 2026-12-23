import { api } from './api'

// GET /admin/analytics/revenue (apps/api features/admin/analytics/revenue)
export type RevenueProduct = 'AD_PLAN' | 'FEATURE_AD' | 'COMPANY_PLAN'

interface Money {
  amount: number
  count: number
}

export interface AdminRevenue {
  from: string
  to: string
  previousFrom: string
  previousTo: string
  currency: 'KWD'
  excludeInternal: boolean
  kpis: {
    revenue: { current: number; previous: number; changePct: number | null }
    paidInvoices: { current: number; previous: number }
    payingAccounts: { current: number; previous: number }
    averageInvoice: { current: number | null; previous: number | null }
    discountGiven: { current: number; previous: number }
  }
  byProduct: Record<RevenueProduct, Money>
  byPlan: { planName: string; product: RevenueProduct; amount: number; count: number }[]
  months: ({ month: string; total: number } & Record<RevenueProduct, number>)[]
  discounts: { code: string; uses: number; discountGiven: number; revenue: number }[]
  trials: {
    current: { started: number; converted: number; rate: number | null }
    previous: { started: number; converted: number; rate: number | null }
    medianDaysToPaid: number | null
  }
  subscriptions: {
    companyPaidActive: number
    companyPaidExpiring30d: number
    companyTrialsActive: number
    adSlotsActive: number
  }
  allTime: {
    revenuePaid: number
    total: number
    paid: number
    pending: number
    cancelled: number
    unpaid: { pending: Money; overdue: Money }
  }
}

export async function fetchAdminRevenue(params: {
  from?: string
  to?: string
  excludeInternal?: boolean
}): Promise<AdminRevenue> {
  const res = await api.get<AdminRevenue>('/admin/analytics/revenue', { params })
  return res.data
}
