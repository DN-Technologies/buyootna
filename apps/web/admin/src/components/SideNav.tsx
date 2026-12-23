'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { cn } from '@/lib/utils'
import { useActiveAccountType } from '@/lib/active-account-type'
import { pagePermission } from '@/lib/admin-access'
import { useAdminAccess } from '@/components/access/AdminAccessContext'
import {
  DashboardIcon,
  IndividualsIcon,
  CompaniesIcon,
  OfficesIcon,
  BillingIcon,
  PackagesIcon,
  ReportsNavIcon,
} from '@/components/icons/AdminIcons'
import {
  Activity as ActivityNavIcon,
  History as LogsNavIcon,
  Store as MarketplaceNavIcon,
  TrendingUp as GrowthNavIcon,
  TicketPercent as DiscountCodesIcon,
  ToggleRight as FeatureFlagsIcon,
  UsersRound as TeamNavIcon,
  FileDown as ExportsNavIcon,
  MessagesSquare as ConversationsNavIcon,
  HeartPulse as SystemNavIcon,
  BellRing as AlertsNavIcon,
  ChartColumn as RevenueNavIcon,
} from 'lucide-react'

interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string; color?: string }>
  // Shown only while this feature flag is on for the admin
  flag?: string
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    label: 'نظرة عامة',
    items: [
      { title: 'لوحة التحكم', href: '/', icon: DashboardIcon },
      { title: 'النشاط اليومي', href: '/activity', icon: ActivityNavIcon },
    ],
  },
  {
    label: 'إدارة الحسابات',
    items: [
      {
        title: 'الأفراد',
        href: '/users?type=individual',
        icon: IndividualsIcon,
      },
      {
        title: 'المكاتب العقارية',
        href: '/users?type=office',
        icon: OfficesIcon,
      },
      { title: 'الشركات', href: '/users?type=company', icon: CompaniesIcon },
      {
        title: 'النمو والاحتفاظ',
        href: '/growth',
        icon: GrowthNavIcon,
        flag: 'admin-v2-analytics',
      },
    ],
  },
  {
    label: 'السوق',
    items: [
      {
        title: 'العرض والطلب',
        href: '/marketplace',
        icon: MarketplaceNavIcon,
        flag: 'admin-v2-analytics',
      },
    ],
  },
  {
    label: 'المالية',
    items: [
      {
        title: 'الإيرادات',
        href: '/revenue',
        icon: RevenueNavIcon,
        flag: 'admin-v2-analytics',
      },
      { title: 'الاشتراكات والفواتير', href: '/billing', icon: BillingIcon },
      { title: 'الباقات والأسعار', href: '/plans', icon: PackagesIcon },
      {
        title: 'أكواد الخصم',
        href: '/discount-codes',
        icon: DiscountCodesIcon,
      },
    ],
  },
  {
    label: 'ادارة المنصة',
    items: [
      {
        title: 'البلاغات',
        href: '/reports',
        icon: ReportsNavIcon,
      },
      {
        title: 'المحادثات',
        href: '/conversations',
        icon: ConversationsNavIcon,
        flag: 'admin-v2-conversations',
      },
      { title: 'سجل العمليات', href: '/logs', icon: LogsNavIcon },
      {
        title: 'مفاتيح الميزات',
        href: '/feature-flags',
        icon: FeatureFlagsIcon,
      },
      {
        title: 'ملفات التصدير',
        href: '/exports',
        icon: ExportsNavIcon,
        flag: 'admin-v2-exports',
      },
      {
        title: 'صحة النظام',
        href: '/system',
        icon: SystemNavIcon,
        flag: 'admin-v2-system',
      },
      {
        title: 'التنبيهات',
        href: '/alerts',
        icon: AlertsNavIcon,
        flag: 'admin-v2-alerts',
      },
      {
        title: 'فريق الإدارة والأدوار',
        href: '/roles',
        icon: TeamNavIcon,
        flag: 'admin-v2-access',
      },
    ],
  },
]

/**
 * The menu items this admin may open (each needs its page's view
 * permission), in menu order. Hiding only: the server checks every request.
 */
export function useVisibleNavGroups(): NavGroup[] {
  const { can, flag } = useAdminAccess()
  return navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          (!item.flag || flag(item.flag)) && can(pagePermission(item.href)),
      ),
    }))
    .filter((group) => group.items.length > 0)
}

function SideNavContent() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  // A user's page has no ?type=: it's the type of the identity it shows
  const pageType = useActiveAccountType()
  const currentType = searchParams?.get('type') || pageType
  const visibleGroups = useVisibleNavGroups()

  const isItemActive = (href: string) => {
    const [targetPath, queryString] = href.split('?')
    const targetParams = new URLSearchParams(queryString || '')
    const targetType = targetParams.get('type')

    if (targetPath === '/') {
      return pathname === '/'
    }

    if (targetType) {
      return (
        pathname.startsWith(targetPath) &&
        (currentType === targetType ||
          (!currentType && targetType === 'individual'))
      )
    }

    return pathname === targetPath || pathname.startsWith(`${targetPath}/`)
  }

  return (
    <div
      className="w-60 bg-white border-l border-[#ECECEC] flex flex-col h-full relative select-none"
      dir="rtl"
    >
      {/* Brand Header matching Figma 2954:143128 */}
      <div className="h-17.5 border-b border-[#ECECEC] flex items-center justify-start px-6 shrink-0">
        <Link href="/" className="flex items-center">
          <Image
            src="/buyootna-logo.png"
            alt="Buyootna"
            width={138}
            height={34}
            priority
            className="h-8.5 w-auto object-contain"
          />
        </Link>
      </div>

      {/* Navigation Groups matching Figma 2954:143129 */}
      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-6 space-y-3.5">
        {visibleGroups.map((group) => (
          <div key={group.label} className="space-y-1">
            {/* Group Label */}
            <div className="px-3 py-1 text-right">
              <span className="font-['Cairo'] font-medium text-[12px] text-[#6B6A6A]">
                {group.label}
              </span>
            </div>

            {/* Group Items */}
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = isItemActive(item.href)
                const Icon = item.icon

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex items-center justify-start gap-2 h-10.5 px-3 rounded-xl transition-colors duration-150 text-right w-full',
                      isActive
                        ? 'bg-primary text-white font-bold'
                        : 'bg-white text-[#111111] hover:bg-[#F8F9FA] font-medium',
                    )}
                  >
                    <Icon
                      className="w-4.5 h-4.5 shrink-0"
                      color={isActive ? '#FFFFFF' : '#111111'}
                    />
                    <span
                      className={cn(
                        "font-['Cairo'] text-[14px] leading-normal tracking-[-0.408px]",
                        isActive
                          ? 'font-bold text-white'
                          : 'font-medium text-[#111111]',
                      )}
                    >
                      {item.title}
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SideNav() {
  return (
    <Suspense
      fallback={
        <div
          className="w-60 bg-white border-l border-[#ECECEC] flex flex-col h-full"
          dir="rtl"
        >
          <div className="h-17.5 border-b border-[#ECECEC] flex items-center justify-center px-6 shrink-0" />
        </div>
      }
    >
      <SideNavContent />
    </Suspense>
  )
}
