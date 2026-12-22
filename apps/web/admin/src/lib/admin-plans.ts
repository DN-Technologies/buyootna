import { api } from './api'

export interface AdminPlan {
  id: string
  slug: string
  name: string
  // What English apps show; null: the Arabic name's English (API lookup)
  nameEn?: string | null
  price: number
  originalPrice: number | null
  discountText: string | null
  badge: string | null
  features: string[]
  color: string
  sortOrder: number
  isActive: boolean
  maxActiveAds: number
  durationDays: number
  maxImagesPerAd: number
  featuredDays: number
  prioritySearch: boolean
  // Offices have their own plans; individuals (and companies' ads) the rest
  audience?: 'INDIVIDUAL' | 'OFFICE'
  // What the plan is sold in (GET /plans): «باقة 1 اعلان», «باقة 3 اعلانات»…
  packages?: AdminPlanPackage[]
}

export interface AdminPlanPackage {
  id: string
  adsCount: number
  featuredAdsCount: number
  validityMonths: number | null
  price: number
}

export interface AdminWalletSlot {
  id: string
  planId: string
  planName: string
  planSlug: string
  color: string
  badge: string | null
  adsRemaining: number
  maxActiveAds: number
  createdAt: string
}

export interface AdminWalletHistoryItem {
  id: string
  displayId: string
  planName: string
  planSlug: string
  status: 'ACTIVE' | 'EXPIRED'
  dateText: string
  createdAt: string
  adsRemaining: number
  // What the bundle started with (the bar: used of total)
  totalAds?: number
}

export interface AdminUserWallet {
  freeAdsRemaining: number
  balanceCounts: { gold: number; silver: number; regular: number }
  slots: AdminWalletSlot[]
  history: AdminWalletHistoryItem[]
}

export async function fetchPlans(): Promise<AdminPlan[]> {
  const res = await api.get('/plans')
  return res.data
}

export async function fetchUserWallet(
  userId: string,
  identityId?: string,
): Promise<AdminUserWallet> {
  const res = await api.get(`/admin/users/${userId}/wallet`, {
    params: { identityId },
  })
  return res.data
}

export interface ChangeUserPlanInput {
  planId: string
  adsRemaining?: number
  // The persona the plan is for (the page's selected identity)
  identityId?: string
}

export async function changeUserPlan(
  userId: string,
  data: ChangeUserPlanInput,
) {
  const res = await api.post(`/admin/users/${userId}/plan`, data)
  return res.data
}

export interface GrantExceptionalFeatureInput {
  identityId?: string
  adsCount?: number
  // «الاعلانات المميزة»: ads that publish featured
  featuredAdsCount?: number
  photosCount?: number
  durationDays?: number
  priorityVisibility?: boolean
  featuredResultsVisibility?: boolean
  expiryDate?: string
  notifyEmail?: boolean
  notifyApp?: boolean
}

export async function grantExceptionalFeature(
  userId: string,
  data: GrantExceptionalFeatureInput,
): Promise<{ message: string }> {
  const res = await api.post(`/admin/users/${userId}/exceptional-feature`, data)
  return res.data
}

/** A plan as the admin Plans page sees it: with how often it was bought. */
export interface AdminCatalogPlan extends AdminPlan {
  createdAt: string
  subscriptionsCount: number
  subscriptionsThisMonth: number
}

export async function fetchPlanCatalog(): Promise<AdminCatalogPlan[]> {
  const res = await api.get<AdminCatalogPlan[]>('/admin/plans')
  return res.data
}

export type UpdatePlanInput = Partial<
  Pick<
    AdminPlan,
    | 'name'
    | 'nameEn'
    | 'price'
    | 'isActive'
    | 'maxActiveAds'
    | 'durationDays'
    | 'maxImagesPerAd'
    | 'featuredDays'
    | 'prioritySearch'
    | 'features'
  >
>

export async function updatePlan(id: string, data: UpdatePlanInput) {
  const res = await api.patch<AdminPlan>(`/admin/plans/${id}`, data)
  return res.data
}

/**
 * The feature lines the app shows under a plan, built from its numbers so
 * the text never disagrees with what the plan actually gives.
 * English apps read them through the API's plans.json (apps/api/src/i18n):
 * a new or reworded line needs its English there (plan-language.spec).
 */
export function buildPlanFeatures(
  plan: Pick<
    AdminPlan,
    | 'maxActiveAds'
    | 'durationDays'
    | 'maxImagesPerAd'
    | 'featuredDays'
    | 'prioritySearch'
  >,
): string[] {
  const lines = [
    plan.maxActiveAds === 1
      ? 'اعلان واحد نشط.'
      : `${plan.maxActiveAds} اعلانات نشطة في نفس الوقت.`,
    `مدة النشر ${plan.durationDays} يوم.`,
    `حتى ${plan.maxImagesPerAd} صورة للعقار.`,
  ]
  if (plan.featuredDays > 0) {
    lines.push(`تثبيت ${plan.featuredDays} ايام في نتائج البحث.`)
  }
  if (plan.prioritySearch) lines.push('اولوية الظهور في البحث الجغرافي.')
  lines.push(
    plan.featuredDays > 0
      ? 'ظهور في نتائج البحث المميزة.'
      : 'ظهور في نتائج البحث.',
    'تواصل مباشر مع المهتمين.',
  )
  return lines
}

/** A company subscription plan, with its SMS invoice allowance per period. */
export interface AdminCompanyPlan {
  id: string
  slug: string
  name: string
  durationMonths: number
  price: number
  isActive: boolean
  smsInvoiceAllowance: number
}

export async function fetchCompanyPlans(): Promise<AdminCompanyPlan[]> {
  const res = await api.get<AdminCompanyPlan[]>('/admin/company-plans')
  return res.data
}

/** How many invoices by SMS a company gets per period (owner: 30 / 75 / 180). */
export async function updateCompanySmsAllowance(id: string, smsInvoiceAllowance: number) {
  const res = await api.patch<AdminCompanyPlan>(`/admin/company-plans/${id}`, {
    smsInvoiceAllowance,
  })
  return res.data
}
