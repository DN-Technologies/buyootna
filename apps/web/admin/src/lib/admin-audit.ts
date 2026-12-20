import { api } from './api'

export interface AdminAuditRow {
  id: string
  seq: string
  at: string
  actorType: 'ADMIN' | 'SYSTEM'
  actor: { id: string; name: string | null } | null
  actorRoleKeys: string[]
  ip: string | null
  userAgent: string | null
  action: string
  targetType: string | null
  targetId: string | null
  targetLabel: string | null
  targetUser: { id: string; name: string | null } | null
  reason: string | null
  metadata: Record<string, unknown> | null
}

export interface AdminAuditResponse {
  data: AdminAuditRow[]
  meta: { total: number; currentPage: number; limit: number; totalPages: number }
}

export interface AdminAuditFilters {
  actorUserId?: string
  action?: string
  targetType?: string
  targetId?: string
  targetUserId?: string
  ip?: string
  // Kuwait days, YYYY-MM-DD, both inclusive
  fromDay?: string
  toDay?: string
}

export interface AdminAuditChainStatus {
  ok: boolean
  checked: number
  firstBrokenSeq: string | null
  problem: 'hash' | 'link' | null
  checkedAt: string
}

const KUWAIT_OFFSET = '+03:00'

function kuwaitDayStart(day: string): string {
  return new Date(`${day}T00:00:00${KUWAIT_OFFSET}`).toISOString()
}

function nextKuwaitDayStart(day: string): string {
  const start = new Date(`${day}T00:00:00${KUWAIT_OFFSET}`)
  return new Date(start.getTime() + 24 * 60 * 60 * 1000).toISOString()
}

/** The new audit log (GET /admin/audit), filtered on the server. */
export async function fetchAudit(
  filters: AdminAuditFilters,
  page = 1,
  limit = 20,
): Promise<AdminAuditResponse> {
  const { fromDay, toDay, ...rest } = filters
  const params: Record<string, string | number> = { page, limit }
  for (const [key, value] of Object.entries(rest)) {
    if (typeof value === 'string' && value.trim()) params[key] = value.trim()
  }
  if (fromDay) params.from = kuwaitDayStart(fromDay)
  if (toDay) params.to = nextKuwaitDayStart(toDay)
  const res = await api.get<AdminAuditResponse>('/admin/audit', { params })
  return res.data
}

/** Recomputes the hash chain on the server. */
export async function verifyAudit(): Promise<AdminAuditChainStatus> {
  const res = await api.get<AdminAuditChainStatus>('/admin/audit/verify')
  return res.data
}
