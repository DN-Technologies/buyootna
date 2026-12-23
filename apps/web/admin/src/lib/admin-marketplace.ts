import { api } from './api'

// GET /admin/analytics/marketplace (apps/api features/admin/analytics/marketplace)
export interface Compared {
  current: number
  previous: number
  changePct: number | null
}

export type CloseReason = 'SOLD' | 'RENTED' | 'EXCHANGED' | 'OTHER'
export type PlacesLevel = 'governorate' | 'area'

export interface MarketDay {
  day: string
  published: number
  closings: number
  live: number | null
  partialDay: boolean
}

export interface PlaceRow {
  id: string | null
  name: string | null
  governorate: string | null
  live: number
  published: number
  views: number
  chats: number
  closings: number
}

export interface AdminMarketplace {
  from: string
  to: string
  previousFrom: string
  previousTo: string
  today: string
  timezone: 'Asia/Kuwait'
  excludedAccounts: number
  supply: {
    liveNow: number
    liveByType: { key: string; value: number }[]
    liveByCategory: { key: string; value: number }[]
    published: Compared
    closings: Compared
    deals: Compared
    closingsByReason: Record<CloseReason, Compared>
    medianDaysToClose: { current: number | null; previous: number | null }
    priceDrops: Compared
    priceDropListings: number
  }
  demand: {
    favorites: Compared
    alertsCreated: Compared
    alertsActive: number
    alertMatches: Compared
    searches: null
    searchesPendingOn: 'P2-2'
  }
  requests: {
    created: Compared
    withOffer: number
    accepted: number
    completed: number
    offersSent: Compared
    medianHoursToFirstOffer: number | null
  }
  days: MarketDay[]
  places: { level: PlacesLevel; governorateId: string | null; rows: PlaceRow[] }
}

export async function fetchAdminMarketplace(params: {
  from?: string
  to?: string
  places?: PlacesLevel
  governorateId?: string
}): Promise<AdminMarketplace> {
  const res = await api.get<AdminMarketplace>('/admin/analytics/marketplace', { params })
  return res.data
}
