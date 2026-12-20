'use client'

import { createContext, useContext } from 'react'
import type { AdminMe, AdminPermission } from '@/lib/admin-access'

export interface AdminAccess {
  // null: unknown (an API without roles yet, or /admin/me failed). The
  // portal then hides nothing; the server still refuses what it must.
  me: AdminMe | null
  flags: Record<string, boolean>
}

const AdminAccessContext = createContext<AdminAccess>({ me: null, flags: {} })

export const AdminAccessProvider = AdminAccessContext.Provider

export function useAdminAccess() {
  const access = useContext(AdminAccessContext)
  const can = (permission: AdminPermission | null): boolean =>
    permission === null ||
    access.me === null ||
    access.me.permissions.includes(permission)
  const flag = (key: string): boolean => access.flags[key] === true
  return { ...access, can, flag }
}
