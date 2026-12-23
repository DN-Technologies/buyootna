import { api } from './api'

/** The server's permission keys (apps/api/src/features/admin/access/admin-permissions.ts). */
export type AdminPermission =
  | 'dashboard.view'
  | 'growth.analytics.view'
  | 'users.view'
  | 'users.create'
  | 'users.suspend'
  | 'users.delete'
  | 'users.export'
  | 'users.notify'
  | 'users.reset_password'
  | 'users.notes'
  | 'verifications.view'
  | 'verifications.decide'
  | 'reports.view'
  | 'reports.resolve'
  | 'reports.enforce'
  | 'listings.moderate'
  | 'content.moderate'
  | 'billing.view'
  | 'billing.change_plan'
  | 'billing.coupons'
  | 'plans.view'
  | 'plans.edit'
  | 'discounts.view'
  | 'discounts.edit'
  | 'flags.view'
  | 'flags.edit'
  | 'audit.view'
  | 'team.view'
  | 'team.manage'

export interface AdminRoleRef {
  key: string
  name: string
}

export interface AdminMe {
  userId: string
  roles: AdminRoleRef[]
  permissions: AdminPermission[]
  isOwner: boolean
}

export interface AdminTeamMember {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  isAdmin: boolean
  roles: (AdminRoleRef & { grantedAt: string })[]
  lastSignInAt: string | null
  twoStepEnabled: boolean
}

export interface AdminPermissionInfo {
  key: AdminPermission
  area: string
  label: string
  sensitive: boolean
}

export interface AdminRoleInfo {
  key: string
  name: string
  description: string
  isSystem: boolean
  permissions: AdminPermission[]
  holders: number
}

export interface AdminRolesResponse {
  roles: AdminRoleInfo[]
  permissions: AdminPermissionInfo[]
}

export async function fetchAdminMe(): Promise<AdminMe> {
  const res = await api.get<AdminMe>('/admin/me')
  return res.data
}

export async function fetchAdminTeam(): Promise<AdminTeamMember[]> {
  const res = await api.get<AdminTeamMember[]>('/admin/team')
  return res.data
}

export async function fetchAdminRoles(): Promise<AdminRolesResponse> {
  const res = await api.get<AdminRolesResponse>('/admin/roles')
  return res.data
}

/** Replaces an admin's roles (Owner only; the last Owner can't be removed). */
export async function setAdminRoles(
  userId: string,
  roleKeys: string[],
): Promise<AdminTeamMember | null> {
  const res = await api.put<AdminTeamMember | null>(
    `/admin/team/${userId}/roles`,
    { roleKeys },
  )
  return res.data
}

/** Flags resolved for the signed-in admin (GET /config/flags). */
export async function fetchMyFlags(): Promise<Record<string, boolean>> {
  const res = await api.get<Record<string, boolean>>('/config/flags')
  return res.data ?? {}
}

/**
 * What each page needs, by path prefix. Only for hiding: the server checks
 * every request itself.
 */
const PAGE_PERMISSIONS: { prefix: string; exact?: boolean; permission: AdminPermission }[] = [
  { prefix: '/', exact: true, permission: 'dashboard.view' },
  { prefix: '/activity', permission: 'growth.analytics.view' },
  { prefix: '/marketplace', permission: 'growth.analytics.view' },
  { prefix: '/growth', permission: 'growth.analytics.view' },
  { prefix: '/users', permission: 'users.view' },
  { prefix: '/verifications', permission: 'verifications.view' },
  { prefix: '/billing', permission: 'billing.view' },
  { prefix: '/revenue', permission: 'billing.view' },
  { prefix: '/plans', permission: 'plans.view' },
  { prefix: '/discount-codes', permission: 'discounts.view' },
  { prefix: '/reports', permission: 'reports.view' },
  { prefix: '/conversations', permission: 'growth.analytics.view' },
  { prefix: '/logs', permission: 'audit.view' },
  { prefix: '/feature-flags', permission: 'flags.view' },
  { prefix: '/exports', permission: 'users.export' },
  { prefix: '/system', permission: 'flags.view' },
  { prefix: '/alerts', permission: 'flags.view' },
  { prefix: '/roles', permission: 'team.view' },
]

export function pagePermission(path: string): AdminPermission | null {
  const [pathname] = path.split('?')
  const hit = PAGE_PERMISSIONS.find((p) =>
    p.exact
      ? pathname === p.prefix
      : pathname === p.prefix || pathname.startsWith(`${p.prefix}/`),
  )
  return hit?.permission ?? null
}
