'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import SideNav, { useVisibleNavGroups } from '@/components/SideNav'
import TopBar from '@/components/TopBar'
import NoAccess from '@/components/access/NoAccess'
import {
  AdminAccessProvider,
  useAdminAccess,
  type AdminAccess,
} from '@/components/access/AdminAccessContext'
import { api } from '@/lib/api'
import { fetchAdminMe, fetchMyFlags, pagePermission } from '@/lib/admin-access'
import {
  clearSession,
  getStoredUser,
  getToken,
  type StoredUser,
} from '@/lib/auth'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [authorized, setAuthorized] = useState(false)
  const [currentUser, setCurrentUser] = useState<StoredUser | null>(null)
  const [access, setAccess] = useState<AdminAccess>({ me: null, flags: {} })

  useEffect(() => {
    let cancelled = false

    async function checkAuth() {
      const token = getToken()
      if (!token) {
        router.replace('/auth/login')
        return
      }

      // Optimistically show cached user info & layout while we verify the session.
      setCurrentUser(getStoredUser())
      setAuthorized(true)

      try {
        const res = await api.get('/users/me')
        const user = res.data?.user

        if (!user?.isAdmin) {
          clearSession()
          if (!cancelled) {
            setAuthorized(false)
            router.replace('/auth/login')
          }
          return
        }

        if (!cancelled) {
          setCurrentUser(user)
        }

        // Roles decide the menu; an API without /admin/me (or a failure)
        // leaves everything shown, and the server still refuses what it must
        const [me, flags] = await Promise.all([
          fetchAdminMe().catch(() => null),
          fetchMyFlags().catch(() => ({})),
        ])
        if (!cancelled) setAccess({ me, flags })
      } catch {
        if (!cancelled) {
          setAuthorized(false)
          router.replace('/auth/login')
        }
      }
    }

    checkAuth()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleLogout = () => {
    clearSession()
    router.push('/auth/login')
  }

  if (!authorized) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-white">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <AdminAccessProvider value={access}>
    <div className="min-h-screen flex bg-white text-[#111111]" dir="rtl">
      {/* Desktop Sidebar (Always Visible) */}
      <div className="hidden md:block shrink-0 h-screen sticky top-0">
        <SideNav />
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Drawer Menu */}
      <div
        className={`fixed inset-y-0 right-0 z-50 transform ${mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'} transition-transform duration-200 ease-in-out md:hidden`}
      >
        <SideNav />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Figma TopBar (node 2321:591) */}
        <TopBar
          user={currentUser}
          mobileMenuOpen={mobileMenuOpen}
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
          onLogout={handleLogout}
        />

        {/* Scrollable Main Area */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <PermittedPage>{children}</PermittedPage>
        </main>
      </div>
    </div>
    </AdminAccessProvider>
  )
}

/**
 * The page, or «لا تملك صلاحية» when the admin's roles don't include its
 * view permission. The dashboard (/) sends them to the first page they can
 * open instead.
 */
function PermittedPage({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { can } = useAdminAccess()
  const groups = useVisibleNavGroups()
  const firstAllowed = groups[0]?.items[0]?.href ?? null
  const allowed = can(pagePermission(pathname))

  useEffect(() => {
    if (!allowed && pathname === '/' && firstAllowed && firstAllowed !== '/') {
      router.replace(firstAllowed)
    }
  }, [allowed, pathname, firstAllowed, router])

  if (allowed) return <>{children}</>
  return <NoAccess homeHref={firstAllowed} />
}

