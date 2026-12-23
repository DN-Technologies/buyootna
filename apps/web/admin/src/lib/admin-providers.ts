import { api } from './api'

/** «مراجعة مقدمي الخدمة» (API: apps/api/src/features/providers/review). */
export type ProviderStatus = 'DRAFT' | 'PENDING' | 'CHANGES_REQUESTED' | 'APPROVED' | 'REJECTED'
export type ProviderBadge = 'VERIFIED' | 'EXPIRED' | 'NONE'
export type QueueStatus = Exclude<ProviderStatus, 'DRAFT'> | 'ALL'
export type IdImageSide = 'front' | 'back' | 'selfie'

export const PROVIDER_STATUS_LABEL: Record<ProviderStatus, string> = {
  DRAFT: 'لم يُرسل',
  PENDING: 'بانتظار المراجعة',
  CHANGES_REQUESTED: 'مطلوب تعديل',
  APPROVED: 'معتمد',
  REJECTED: 'مرفوض',
}

export const BADGE_LABEL: Record<ProviderBadge, string> = {
  VERIFIED: 'موثّق',
  EXPIRED: 'انتهت البطاقة المدنية',
  NONE: 'غير موثّق',
}

export const SIDE_LABEL: Record<IdImageSide, string> = {
  front: 'البطاقة (الوجه)',
  back: 'البطاقة (الخلف)',
  selfie: 'السلفي',
}

/** What the admin can send back, as the app's sign-up names it. */
export const PROFILE_FIELDS: { key: string; label: string }[] = [
  { key: 'name', label: 'الاسم الكامل' },
  { key: 'dateOfBirth', label: 'تاريخ الميلاد' },
  { key: 'avatar', label: 'الصورة الشخصية' },
  { key: 'mainTrade', label: 'التخصص الرئيسي' },
  { key: 'trades', label: 'التخصصات الإضافية' },
  { key: 'services', label: 'الخدمات' },
  { key: 'serviceAreas', label: 'مناطق الخدمة' },
  { key: 'experienceYears', label: 'سنوات الخبرة' },
  { key: 'bio', label: 'النبذة' },
  { key: 'workingHours', label: 'مواعيد العمل' },
  { key: 'portfolio', label: 'معرض الأعمال' },
]
// Naming one of these asks for a new ID check (new photos)
export const ID_FIELDS: { key: string; label: string }[] = [
  { key: 'civilIdNumber', label: 'الرقم المدني' },
  { key: 'civilIdExpiry', label: 'تاريخ انتهاء البطاقة' },
  { key: 'front', label: 'صورة البطاقة (الوجه)' },
  { key: 'back', label: 'صورة البطاقة (الخلف)' },
  { key: 'selfie', label: 'صورة السلفي' },
]

export interface ProviderQueueRow {
  identityId: string
  userId: string
  name: string
  avatarUrl: string | null
  phone: string | null
  mainTrade: string
  mainTradeLabel: string
  status: ProviderStatus
  submittedAt: string | null
  reviewedAt: string | null
  checkStatus: ProviderStatus | null
  badge: ProviderBadge
}

export interface ProviderQueue {
  data: ProviderQueueRow[]
  meta: { total: number; page: number; limit: number; totalPages: number }
  counts: Record<ProviderStatus, number>
}

export interface ProviderCheck {
  id: string
  status: ProviderStatus
  civilIdNumber: string
  civilIdExpiry: string | null
  declarationAt: string
  submittedAt: string
  reviewedAt: string | null
  reviewedById: string | null
  issues: Record<string, string> | null
  images: Record<IdImageSide, boolean>
  imagesDeletedAt: string | null
  imagesDeleteAfter: string | null
}

export interface ProviderDetail {
  identityId: string
  name: string
  avatarUrl: string | null
  dateOfBirth: string | null
  mainTrade: string
  mainTradeLabel: string
  tradeLabels: string[]
  serviceLabels: string[]
  serviceAreas: string[]
  experienceYears: number | null
  bio: string | null
  portfolio: string[]
  acceptingRequests: boolean
  status: ProviderStatus
  reviewIssues: Record<string, string> | null
  submittedAt: string | null
  reviewedAt: string | null
  approvedAt: string | null
  badge: ProviderBadge
  user: {
    id: string
    name: string | null
    phone: string | null
    email: string | null
    createdAt: string
    isBlocked: boolean
    isDisabled: boolean
  }
  checks: ProviderCheck[]
}

export async function fetchProviderQueue(params: {
  status?: QueueStatus
  search?: string
  page?: number
}): Promise<ProviderQueue> {
  const res = await api.get<ProviderQueue>('/admin/providers', { params })
  return res.data
}

export async function fetchProvider(identityId: string): Promise<ProviderDetail> {
  const res = await api.get<ProviderDetail>(`/admin/providers/${identityId}`)
  return res.data
}

export async function approveProvider(identityId: string): Promise<ProviderDetail> {
  const res = await api.post<ProviderDetail>(`/admin/providers/${identityId}/approve`)
  return res.data
}

export async function requestProviderChanges(
  identityId: string,
  issues: Record<string, string>,
): Promise<ProviderDetail> {
  const res = await api.post<ProviderDetail>(`/admin/providers/${identityId}/request-changes`, {
    issues,
  })
  return res.data
}

export async function rejectProvider(identityId: string, reason: string): Promise<ProviderDetail> {
  const res = await api.post<ProviderDetail>(`/admin/providers/${identityId}/reject`, { reason })
  return res.data
}

/**
 * A 60-second signed link to one ID image. Each call is written to the audit
 * log before the link is made, so ask only when the admin opens the image.
 */
export async function fetchIdImageUrl(
  identityId: string,
  checkId: string,
  side: IdImageSide,
): Promise<string> {
  const res = await api.get<{ url: string }>(
    `/admin/providers/${identityId}/checks/${checkId}/images/${side}`,
  )
  return res.data.url
}
