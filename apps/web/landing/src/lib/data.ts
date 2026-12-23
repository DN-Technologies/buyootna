import type {
  Company,
  CompanyProfile,
  ListingType,
  Office,
  OfficeProfile,
  Page,
  Property,
  PropertyDetails,
  PublicReel,
} from './types'
import { getLocale } from '@/i18n/server'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.buyootna.cloud'
// The public lists change slowly; a few minutes of caching keeps the site fast
const REVALIDATE_SECONDS = 300

const EMPTY_META = {
  total: 0,
  current: 1,
  limit: 0,
  totalPages: 0,
  hasNextPage: false,
}

/** The page's language, which the API answers in (Arabic by default). */
async function languageHeaders(): Promise<Record<string, string>> {
  return { 'X-App-Language': await getLocale() }
}

type Query = Record<string, string | number | undefined | null>

function toQueryString(query: Query): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

/**
 * A page of a public list. A failed or malformed response comes back as an
 * empty page, so one unavailable list never takes the whole page down.
 */
async function getPage<T>(path: string, query: Query): Promise<Page<T>> {
  try {
    const response = await fetch(`${API_URL}${path}${toQueryString(query)}`, {
      headers: await languageHeaders(),
      next: { revalidate: REVALIDATE_SECONDS },
    })
    if (!response.ok) return { data: [], meta: EMPTY_META }
    const body = (await response.json()) as Partial<Page<T>>
    return {
      data: Array.isArray(body.data) ? body.data : [],
      meta: body.meta ?? EMPTY_META,
    }
  } catch {
    return { data: [], meta: EMPTY_META }
  }
}

export interface PropertyQuery {
  type?: ListingType
  governorateId?: string
  areaId?: string
  category?: string
  minPrice?: number
  maxPrice?: number
  // Exchange ads only
  requestYear?: number
  requiredYear?: number
  sort?: 'DEFAULT' | 'NEWEST' | 'OLDEST' | 'PRICE_DESC' | 'PRICE_ASC'
  page?: number
  limit?: number
}

export const getProperties = (query: PropertyQuery = {}) =>
  getPage<Property>('/properties', { ...query })

export interface CompanyQuery {
  category?: string
  search?: string
  // Comma-separated, as the search box sends them
  specialty?: string
  location?: string
  page?: number
  limit?: number
}

export const getCompanies = (query: CompanyQuery = {}) =>
  getPage<Company>('/users/companies', { ...query })

export interface OfficeQuery {
  search?: string
  location?: string
  page?: number
  limit?: number
}

export const getOffices = (query: OfficeQuery = {}) =>
  getPage<Office>('/users/offices', { ...query })

/**
 * One reel, as anyone may see it, or null when it's gone, hidden, or reels are
 * still switched off. Refreshed every minute, so a takedown reaches this page
 * soon. Asks as a guest: a tester's access doesn't apply here.
 */
export async function getReel(id: string): Promise<PublicReel | null> {
  try {
    const response = await fetch(`${API_URL}/reels/${encodeURIComponent(id)}`, {
      headers: await languageHeaders(),
      next: { revalidate: 60 },
    })
    if (!response.ok) return null
    return (await response.json()) as PublicReel
  } catch {
    return null
  }
}

/**
 * One ad with its advertiser, or null when it doesn't exist, was removed,
 * or isn't live. Refreshed every minute so views and edits show up soon.
 */
export async function getProperty(id: string): Promise<PropertyDetails | null> {
  try {
    const response = await fetch(
      `${API_URL}/properties/${encodeURIComponent(id)}`,
      { headers: await languageHeaders(), next: { revalidate: 60 } },
    )
    if (!response.ok) return null
    const property = (await response.json()) as PropertyDetails
    return property.status === 'ACTIVE' && !property.isHidden ? property : null
  } catch {
    return null
  }
}

/**
 * A company's or office's public profile, or null when it doesn't exist or
 * the lists don't show it (not approved yet, suspended): a page on this site
 * would make it look approved. Refreshed every minute, like the ads.
 */
async function getProfile<T extends { isListed: boolean }>(
  kind: 'company' | 'office',
  id: string,
): Promise<T | null> {
  try {
    const response = await fetch(
      `${API_URL}/users/${kind}/${encodeURIComponent(id)}`,
      { headers: await languageHeaders(), next: { revalidate: 60 } },
    )
    if (!response.ok) return null
    const profile = (await response.json()) as T
    return profile.isListed ? profile : null
  } catch {
    return null
  }
}

export const getCompany = (id: string) =>
  getProfile<CompanyProfile>('company', id)

export const getOffice = (id: string) => getProfile<OfficeProfile>('office', id)

/** An invoice as its private link shows it (no contact or delivery details). */
export interface PublicInvoice {
  id: string
  invoiceNo: string
  title: string
  clientName: string
  clientType?: string
  clientNo?: string
  warrantyMonths: string | null
  issueDate: string
  dueDate: string | null
  project: string | null
  clientLocation: string | null
  paymentStatus: 'PAID' | 'OVERDUE' | 'PENDING' | 'CANCELLED'
  items: { name: string; price: number; qty: number }[]
  subtotal: number
  discount: number
  total: number
  paidAt: string | null
  company: { name: string; logoUrl: string | null; specialty: string | null }
}

/**
 * The invoice a company sent an outside client by email / SMS, by its
 * private code; null when the code is unknown. Never cached: it's personal
 * and can be paid or cancelled at any time.
 */
export async function getPublicInvoice(
  token: string,
): Promise<PublicInvoice | null> {
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return null
  try {
    const response = await fetch(
      `${API_URL}/public/invoices/${encodeURIComponent(token)}`,
      { headers: await languageHeaders(), cache: 'no-store' },
    )
    if (!response.ok) return null
    return (await response.json()) as PublicInvoice
  } catch {
    return null
  }
}
