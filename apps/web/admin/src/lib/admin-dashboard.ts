import { api } from './api'

// A change in % against the comparison period; null when that period's
// value was 0 (shown as «جديد», or no change when both are 0)
export type ChangePct = number | null

export interface AdminDashboardMetrics {
  totalUsers: number
  // Accounts created before the start of this Kuwait month
  totalUsersPrevious: number
  totalUsersChangePct: ChangePct
  // Companies on their free trial now (not free-plan users)
  companyTrials: number
  companyTrialsPrevious: number
  companyTrialsChangePct: ChangePct
  // KWD paid this Kuwait month so far, and over the same stretch of last month
  revenueTotal: number
  revenuePrevious: number
  revenueChangePct: ChangePct
  // PENDING reports since midnight Kuwait time
  newReportsCount: number
}

export interface AdminDashboardPeriod {
  timeZone: string
  weekStartsOn: string
  monthStart: string
  previousMonthStart: string
  previousMonthSameSpanEnd: string
}

export interface AdminDashboardUsersByType {
  individual: number
  company: number
  office: number
}

export interface AdminDashboardRevenueMonth {
  month: string
  year: number
  amount: number
}

export interface AdminDashboardRecentRegistration {
  // The profile this row is about; `userId` is the account it belongs to
  id: string
  userId?: string
  name: string
  email: string
  accountType: 'فرد' | 'شركة' | 'مكتب عقاري'
  planName: string | null
  createdAt: string
}

export interface AdminDashboardPendingVerification {
  identityId: string
  name: string
  type: 'شركة' | 'مكتب عقاري'
  licenseNumber: string | null
  licenseActivity: string | null
  licenseExpiry: string | null
  // The uploaded licence (image or PDF)
  licenseFileUrl?: string | null
  logoUrl: string | null
  createdAt: string
  status?: string | null
  sentAt?: string | null
  // «تجديد»: a verified account's renewed licence, replacing this expiry
  renewal?: boolean
  currentLicenseExpiry?: string | null
}

export interface AdminDashboardResponse {
  metrics: AdminDashboardMetrics
  usersByType: AdminDashboardUsersByType
  revenueByMonth: AdminDashboardRevenueMonth[]
  recentRegistrations: AdminDashboardRecentRegistration[]
  pendingVerifications: AdminDashboardPendingVerification[]
  period: AdminDashboardPeriod
  // Internal accounts (admins, App Store review, QA numbers) left out
  excludedAccounts: number
  generatedAt: string
}

export async function fetchAdminDashboard(): Promise<AdminDashboardResponse> {
  const res = await api.get('/admin/dashboard')
  return res.data
}

export interface UpdateIdentityStatusOptions {
  status: 'APPROVED' | 'REJECTED'
  reason?: string
  notifyEmail?: boolean
  notifyInApp?: boolean
}

export async function updateIdentityStatus(
  identityId: string,
  options: UpdateIdentityStatusOptions,
) {
  const res = await api.patch(`/admin/identities/${identityId}/status`, options)
  return res.data
}

// A company's «طلب التوثيق»: the fields it must fix, a reason each
export type VerificationIssueField =
  'licenseFile' | 'licenseNumber' | 'licenseActivity' | 'licenseExpiry'

export type VerificationIssues = Partial<Record<VerificationIssueField, string>>

export interface RequestIdentityEditOptions {
  // A general note; optional when `issues` names a field
  notes?: string
  issues?: VerificationIssues
  notifyEmail?: boolean
  notifyInApp?: boolean
}

export async function requestIdentityEdit(
  identityId: string,
  options: RequestIdentityEditOptions,
) {
  const res = await api.post(
    `/admin/identities/${identityId}/request-edit`,
    options,
  )
  return res.data
}

// Formats an ISO timestamp as a short Arabic relative time string, e.g.
// "منذ ساعتين" -- matches apps/mobile's formatTimeAgo convention.
export function formatRelativeArabicTime(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''

  const seconds = Math.max(0, (Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'الآن'

  const minutes = Math.floor(seconds / 60)
  if (minutes < 60)
    return minutes === 1
      ? 'منذ دقيقة'
      : minutes === 2
        ? 'منذ دقيقتين'
        : minutes <= 10
          ? `منذ ${minutes} دقائق`
          : `منذ ${minutes} دقيقة`

  const hours = Math.floor(minutes / 60)
  if (hours < 24)
    return hours === 1
      ? 'منذ ساعة'
      : hours === 2
        ? 'منذ ساعتين'
        : hours <= 10
          ? `منذ ${hours} ساعات`
          : `منذ ${hours} ساعة`

  const days = Math.floor(hours / 24)
  if (days < 30)
    return days === 1
      ? 'منذ يوم'
      : days === 2
        ? 'منذ يومين'
        : days <= 10
          ? `منذ ${days} أيام`
          : `منذ ${days} يوم`

  const months = Math.floor(days / 30)
  if (months < 12)
    return months === 1
      ? 'منذ شهر'
      : months === 2
        ? 'منذ شهرين'
        : months <= 10
          ? `منذ ${months} أشهر`
          : `منذ ${months} شهر`

  const years = Math.floor(months / 12)
  return years === 1
    ? 'منذ سنة'
    : years === 2
      ? 'منذ سنتين'
      : years <= 10
        ? `منذ ${years} سنوات`
        : `منذ ${years} سنة`
}
