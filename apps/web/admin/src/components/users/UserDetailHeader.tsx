'use client'

import { Fragment, useState, useRef, useEffect, type ReactNode } from 'react'
import Link from 'next/link'
import { MapPin, Building2 } from 'lucide-react'
import Skeleton from '@/components/ui/Skeleton'

export interface UserDetailHeaderProps {
  name: string
  email: string
  accountType: string
  planLabel: string
  statusLabel: 'نشط' | 'محظور' | 'موقوف'
  avatarUrl?: string | null
  location?: string
  userId?: string
  // A company's / office's licence, shown instead of the account id
  licenseNumber?: string | null
  isOffice?: boolean
  loading?: boolean
  onActionSelect?: (action: string) => void
  // The account's identities (فرد / شركة / مكتب), when it has several
  identitySwitcher?: ReactNode
  // «العودة»: the list of the shown identity's type
  backHref?: string
  // The list's name in the breadcrumb (الأفراد / المكاتب العقارية / الشركات)
  sectionLabel?: string
  // Shown inside the header block, above its bottom border (the stats)
  children?: ReactNode
}

const statusStyles: Record<string, string> = {
  نشط: 'bg-[rgba(18,194,129,0.1)] text-[#018B1B]',
  محظور: 'bg-[#FEF3F2] text-[#9C1E28]',
  موقوف: 'bg-[#FFFBEB] text-[#B45309]',
}


export default function UserDetailHeader({
  name,
  email,
  accountType,
  planLabel,
  statusLabel,
  avatarUrl,
  location,
  userId,
  licenseNumber,
  isOffice = false,
  loading = false,
  onActionSelect,
  identitySwitcher,
  backHref = '/users',
  sectionLabel = 'الأفراد',
  children,
}: UserDetailHeaderProps) {
  // Figma 9051:51264
  const trail = ['إدارة الحسابات', sectionLabel, loading ? '...' : name]
  const [actionsOpen, setActionsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setActionsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Figma 5634:112892 (owner decision D38: its five plus «منح كوبون خصم»);
  // a suspended or banned account gets the way back instead, as the list
  // (D12)
  const actions: { label: string; action: string; color?: string }[] = [
    { label: 'ارسال اشعار', action: 'send_notification' },
    { label: 'شراء باقة', action: 'change_package' },
    { label: 'منح ميزة استثنائية', action: 'add_exceptional_feature' },
    { label: 'منح كوبون خصم', action: 'add_coupon' },
    ...(statusLabel === 'موقوف'
      ? [{ label: 'إعادة التفعيل', action: 'reactivate', color: 'text-[#B97500]' }]
      : statusLabel === 'محظور'
        ? []
        : [{ label: 'تعطيل الحساب', action: 'disable_account', color: 'text-[#B97500]' }]),
    statusLabel === 'محظور'
      ? { label: 'إلغاء حظر المستخدم', action: 'reactivate', color: 'text-[#9C1E28]' }
      : { label: 'حظر المستخدم', action: 'block_user', color: 'text-[#9C1E28]' },
  ]

  return (
    // Figma 9051:51263: breadcrumb, back, title, stats, then the border
    <div
      className="border-b border-[#ECECEC] flex flex-col gap-1 pb-4 w-full text-right font-['Cairo'] relative"
      dir="rtl"
    >
      <div className="flex flex-col gap-1 px-6 md:px-8">
      <nav aria-label="مسار الصفحة" className="flex items-center gap-1.5 pt-3 pb-1.5 text-[14px] leading-[1.5] tracking-[-0.408px]">
        {trail.map((crumb, idx) => (
          <Fragment key={idx}>
            <span
              className={
                idx === trail.length - 1 ? 'text-[#111111]' : 'text-[#A0A0A0]'
              }
            >
              {crumb}
            </span>
            {idx < trail.length - 1 && (
              <img src="/icons/crumb-chevron.svg" width={12} height={12} alt="" className="-mr-1" />
            )}
          </Fragment>
        ))}
      </nav>

      <div className="py-2">
        <Link
          href={backHref}
          className="flex items-center gap-0.5 text-[14px] leading-[1.5] tracking-[-0.408px] text-primary w-fit"
        >
          <img src="/icons/back-chevron.svg" width={12} height={12} alt="" className="rotate-180" />
          <span>العودة</span>
        </Link>
      </div>

      <div className="flex items-start justify-between gap-1.5 py-2.5 flex-wrap">
        {/* User Info Cluster (Right side in RTL) */}
        <div className="flex items-center gap-4">
          {loading ? (
            <Skeleton className="size-16 rounded-full shrink-0" />
          ) : (
            <div className="relative rounded-full size-16 overflow-hidden bg-[#F1F5F9] shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#6B6A6A] font-bold text-[20px]">
                  {name?.charAt(0) || '؟'}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-3.5">
            <div className="flex items-center gap-3.5 flex-wrap">
              {loading ? (
                <>
                  <Skeleton className="h-7 w-36" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </>
              ) : (
                <>
                  <h1 className="h-4 flex items-center font-bold text-[22px] leading-none text-[#111111]">
                    {name}
                  </h1>
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-5 flex items-center gap-1 px-1.5 rounded-full text-[12px] font-medium ${
                        statusStyles[statusLabel] || statusStyles['نشط']
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      <span>{statusLabel}</span>
                    </span>
                    <span className="h-5 flex items-center px-1.5 rounded-full text-[12px] font-medium leading-[16.5px] bg-[#F2F4F7] text-[#344054]">
                      {planLabel.startsWith('الباقة') ? planLabel : `الباقة ${planLabel}`}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-3.5 text-[14px] text-[#6B6A6A] font-medium flex-wrap">
              {loading ? (
                <Skeleton className="h-4 w-60" />
              ) : (
                <>
                  <span className="h-2.5 flex items-center gap-1 leading-none tracking-[-0.408px]">
                    <span className="size-4 flex items-center justify-center shrink-0">
                      <img src="/icons/header-mail.svg" width={14.3333} height={10.3333} alt="" />
                    </span>
                    {email}
                  </span>

                  {isOffice ? (
                    <>
                      {licenseNumber && (
                        <>
                          <span className="text-[#ECECEC]">|</span>
                          <span>رقم الرخصة {licenseNumber}</span>
                        </>
                      )}
                      {location && (
                        <>
                          <span className="text-[#ECECEC]">|</span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4 text-[#6B6A6A]" />
                            {location}
                          </span>
                        </>
                      )}
                      <span className="text-[#ECECEC]">|</span>
                      <span className="flex items-center gap-1">
                        <Building2 className="w-4 h-4 text-[#6B6A6A]" />
                        {accountType}
                      </span>
                    </>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Actions Dropdown Button (Left side in RTL) */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setActionsOpen((prev) => !prev)}
            className="border border-[#E2E8F0] bg-white text-[#111111] text-[14px] font-bold leading-none h-10 px-5 rounded-[20px] flex items-center gap-2 hover:bg-slate-50 transition-colors"
          >
            <span>اجراءات</span>
            <img src="/icons/actions-chevron.svg" width={16} height={16} alt="" />
          </button>

          {actionsOpen && (
            <div
              role="menu"
              className="absolute left-0 mt-2 min-w-36.75 bg-white rounded-md shadow-[0px_4px_6px_0px_#82828233,0px_0px_1px_0px_#82828252] px-3 py-2 z-50 flex flex-col gap-0.5 text-right"
            >
              {actions.map((act) => (
                <button
                  key={act.label}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setActionsOpen(false)
                    onActionSelect?.(act.action)
                  }}
                  className={`h-8 w-full flex items-center text-[14px] font-normal leading-none tracking-[-0.408px] whitespace-nowrap text-right cursor-pointer hover:opacity-70 ${act.color ?? 'text-[#111111]'}`}
                >
                  {act.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {identitySwitcher && !loading && (
        <div className="pt-1">{identitySwitcher}</div>
      )}
      </div>
      {children}
    </div>
  )
}
