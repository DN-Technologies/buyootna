'use client'

import React, { useCallback, useState } from 'react'
/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { Eye, MoreVertical } from 'lucide-react'
import Skeleton from '@/components/ui/Skeleton'
import UserActivityDropdown from './UserActivityDropdown'
import { IDENTITY_TYPE_LABELS } from './IdentitySwitcher'
import type { AdminUserRowIdentity } from '@/lib/admin-users'

// «5 ابريل 2026», as the users list in Figma (5634:68341) writes it
const MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'ابريل',
  'مايو',
  'يونيو',
  'يوليو',
  'اغسطس',
  'سبتمبر',
  'اكتوبر',
  'نوفمبر',
  'ديسمبر',
]

/** "02/12/2026" (the API's dd/mm/yyyy) → «2 ديسمبر 2026»; anything else as is. */
/** The Figma checkbox (Icons / Funcational / Common / Check box). */
function CheckboxIcon({ checked }: { checked: boolean }) {
  return (
    <img
      src={checked ? '/icons/checkbox-on.svg' : '/icons/checkbox-off.svg'}
      alt=""
      width={18}
      height={18}
    />
  )
}

export function formatRegistrationDate(value: string): string {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value ?? '')
  if (!m) return value
  const month = MONTHS[Number(m[2]) - 1]
  return month ? `${Number(m[1])} ${month} ${m[3]}` : value
}

export interface UserRow {
  id: string
  name: string
  email: string
  phone?: string
  accountType?: 'فرد' | 'شركة' | 'مكتب عقاري'
  // Every persona of the account; the others are shown as badges
  identities?: AdminUserRowIdentity[]
  verificationStatus?: 'موثق' | 'غير موثق' | 'قيد الانتظار' | '—'
  subscriptionPlan: string
  adsCount?: number | string
  accountStatus: 'نشط' | 'محظور' | 'موقوف'
  registrationDate: string
  // dd/mm/yyyy; filled by the API in phase 2 (ban dialog's «ينتهي في»)
  planExpiresAt?: string
  // ISO; filled by the API in phase 2 (reset dialog's «آخر تغيير»)
  passwordChangedAt?: string
}

interface UserTableProps {
  users: UserRow[]
  selectedIds?: string[]
  onSelectRow?: (id: string) => void
  onSelectAll?: () => void
  onViewUser?: (user: UserRow) => void
  onStatusChange?: (
    user: UserRow,
    newStatus: 'active' | 'blocked' | 'suspended',
  ) => void
  onDeleteUser?: (user: UserRow) => void
  onSendNotification?: (user: UserRow) => void
  onChangePlan?: (user: UserRow) => void
  onAddCoupon?: (user: UserRow) => void
  onSuspendUser?: (user: UserRow) => void
  onReactivateUser?: (user: UserRow) => void
  onBlockUser?: (user: UserRow) => void
  onResetPassword?: (user: UserRow) => void
  loading?: boolean
  userLabel?: string
  entityName?: string
}

export default function UserTable({
  users,
  selectedIds: externalSelectedIds,
  onSelectRow,
  onSelectAll,
  onViewUser,
  onStatusChange,
  onDeleteUser,
  onSendNotification,
  onChangePlan,
  onAddCoupon,
  onSuspendUser,
  onReactivateUser,
  onBlockUser,
  onResetPassword,
  loading = false,
  userLabel = 'اسم المستخدم',
  entityName = 'مستخدمين',
}: UserTableProps) {
  const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>([])
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const closeMenu = useCallback(() => setActiveMenuId(null), [])

  const selectedIds = externalSelectedIds ?? internalSelectedIds

  const handleToggleSelectAll = () => {
    if (onSelectAll) {
      onSelectAll()
    } else {
      if (selectedIds.length === users.length) {
        setInternalSelectedIds([])
      } else {
        setInternalSelectedIds(users.map((u) => u.id))
      }
    }
  }

  const handleToggleSelectRow = (id: string) => {
    if (onSelectRow) {
      onSelectRow(id)
    } else {
      setInternalSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
      )
    }
  }

  const renderSubscriptionBadge = (plan: UserRow['subscriptionPlan']) => {
    if (!plan || plan === '—' || plan === 'ـــــــ') {
      return <span className="text-[#6B6A6A]">ـــــــ</span>
    }

    const styles: Record<string, string> = {
      الفضية: 'bg-[#F2F4F7] text-[#344054]',
      السنوية: 'bg-[rgba(255,228,21,0.1)] text-[#C27912]',
      الذهبية: 'bg-[rgba(255,228,21,0.1)] text-[#C27912]',
      العادية: 'bg-[#F7F2F6] text-[#344054]',
    }

    return (
      <span
        className={`inline-flex items-center justify-center h-5 px-1.5 rounded-full text-[12px] font-medium leading-[16.5px] ${
          styles[plan] || 'bg-[#F2F4F7] text-[#344054]'
        }`}
      >
        {plan}
      </span>
    )
  }

  const renderStatusBadge = (status: UserRow['accountStatus']) => {
    if (status === 'نشط') {
      return (
        <span className="inline-flex items-center justify-center h-5 px-1.5 rounded-full bg-[rgba(18,194,129,0.1)] text-[#018B1B] text-[12px] font-medium leading-[16.5px]">
          نشط
        </span>
      )
    }

    if (status === 'محظور') {
      return (
        <span className="inline-flex items-center justify-center h-5 px-1.5 rounded-full bg-[#FEF3F2] text-[#9C1E28] text-[12px] font-medium leading-[16.5px]">
          محظور
        </span>
      )
    }

    return (
      <span className="inline-flex items-center justify-center h-5 px-1.5 rounded-full bg-[rgba(245,184,70,0.1)] text-[#DB9718] text-[12px] font-medium leading-[16.5px]">
        موقوف
      </span>
    )
  }

  const allSelected = users.length > 0 && selectedIds.length === users.length

  return (
    <div
      className="w-full overflow-x-auto bg-white font-['Cairo'] relative select-none"
      data-node-id="5634:69158"
    >
      <table
        className="w-full text-right border-collapse table-fixed"
        dir="rtl"
      >
        {/* Column widths from Figma 5634:68428 (a 1136px card) */}
        <colgroup>
          <col className="w-[31.2%]" />
          <col className="w-[15.6%]" />
          <col className="w-[14.7%]" />
          <col className="w-[12.9%]" />
          <col className="w-[17.7%]" />
          <col className="w-[7.9%]" />
        </colgroup>
        {/* Table Header matching Figma 5634:69159 */}
        <thead>
          <tr className="bg-[#FBFBFB] border-b border-[#ECECEC] text-[12px] font-semibold text-[#6B6A6A] h-11">
            <th className="pt-3 pb-4 pr-5 pl-0 text-right">
              <div className="flex items-center gap-4">
                <span className="w-8 flex items-center justify-start shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleSelectAll}
                    className="w-4.5 h-4.5 flex items-center justify-center cursor-pointer shrink-0"
                    aria-label="تحديد الكل"
                    aria-pressed={allSelected}
                  >
                    <CheckboxIcon checked={allSelected} />
                  </button>
                </span>
                <span className="font-semibold text-[12px] text-[#6B6A6A]">
                  {userLabel}
                </span>
              </div>
            </th>
            <th className="pt-3 pb-4 px-0 font-semibold text-[12px] text-[#6B6A6A]">
              الاشتراك
            </th>
            <th className="pt-3 pb-4 px-0 font-semibold text-[12px] text-[#6B6A6A]">
              الاعلانات
            </th>
            <th className="pt-3 pb-4 px-0 font-semibold text-[12px] text-[#6B6A6A]">
              الحالة
            </th>
            <th className="pt-3 pb-4 px-0 font-semibold text-[12px] text-[#6B6A6A]">
              تاريخ التسجيل
            </th>
            <th className="pt-3 pb-4 pr-0 pl-5 text-right font-semibold text-[12px] text-[#6B6A6A]">
              الاجراءات
            </th>
          </tr>
        </thead>

        {/* Table Body */}
        <tbody className="text-[13px]">
          {loading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <tr key={idx} className="h-12 border-b border-[#ECECEC]">
                <td className="py-2.5 px-5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-4.5 w-4.5 rounded-xs" />
                    <div className="flex flex-col gap-1">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-36" />
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-4">
                  <Skeleton className="h-5 w-16 rounded-full" />
                </td>
                <td className="py-2.5 px-4">
                  <Skeleton className="h-4 w-8" />
                </td>
                <td className="py-2.5 px-4">
                  <Skeleton className="h-5 w-14 rounded-full" />
                </td>
                <td className="py-2.5 px-4">
                  <Skeleton className="h-4 w-24" />
                </td>
                <td className="py-2.5 px-5 text-center">
                  <Skeleton className="h-6 w-14 rounded-md mx-auto" />
                </td>
              </tr>
            ))
          ) : users.length === 0 ? (
            <tr>
              <td colSpan={6} className="py-12 text-center text-[#6B6A6A]">
                لا يوجد {entityName} مطابقون للبحث
              </td>
            </tr>
          ) : (
            users.map((user) => {
              const isSelected = selectedIds.includes(user.id)
              const isMenuOpen = activeMenuId === user.id

              return (
                <tr
                  key={user.id}
                  className={`h-12 border-b-[0.5px] border-[#ECECEC] transition-colors ${
                    'bg-white hover:bg-[#F8FAFC]'
                  }`}
                  data-node-id="5634:69176"
                >
                  {/* User Checkbox + Name & Email */}
                  <td className="py-2 pr-5 pl-0">
                    <div className="flex items-center gap-4">
                      <span className="w-8 flex items-center justify-start shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleSelectRow(user.id)}
                          className="w-4.5 h-4.5 flex items-center justify-center cursor-pointer shrink-0"
                          aria-label={`تحديد ${user.name}`}
                          aria-pressed={isSelected}
                        >
                          <CheckboxIcon checked={isSelected} />
                        </button>
                      </span>

                      <div className="flex flex-col gap-1.25 text-right min-w-0">
                        <span className="font-semibold text-[#111111] text-[13px] leading-none truncate">
                          {user.name}
                        </span>
                        <span className="text-[#6B6A6A] text-[12px] font-normal leading-none truncate">
                          {user.email}
                        </span>
                        {(user.identities?.length ?? 0) > 1 && (
                          <span className="flex items-center gap-1 mt-1 flex-wrap">
                            {user
                              .identities!.filter(
                                (i) =>
                                  IDENTITY_TYPE_LABELS[i.type] !==
                                  user.accountType,
                              )
                              .map((i) => (
                                <span
                                  key={i.id}
                                  title={i.name || undefined}
                                  className="h-4.5 flex items-center px-1.5 rounded-full text-[10px] font-medium bg-[#F1F5F9] text-[#475467]"
                                >
                                  + {IDENTITY_TYPE_LABELS[i.type]}
                                </span>
                              ))}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Subscription Plan Badge */}
                  <td className="py-2 px-0">
                    {renderSubscriptionBadge(user.subscriptionPlan)}
                  </td>

                  {/* Ads Count */}
                  <td className="py-2 px-0 text-[#111111] font-normal text-[13px] leading-none">
                    {user.adsCount !== undefined && user.adsCount !== null
                      ? user.adsCount
                      : 'ـــــــ'}
                  </td>

                  {/* Account Status Badge */}
                  <td className="py-2 px-0">
                    {renderStatusBadge(user.accountStatus)}
                  </td>

                  {/* Registration Date */}
                  <td className="py-2 px-0 text-[#6B6A6A] text-[12px] leading-[19.5px] whitespace-nowrap">
                    {formatRegistrationDate(user.registrationDate)}
                  </td>

                  {/* Actions Column */}
                  <td className="py-2 pr-0 pl-5 relative">
                    <div className="flex items-center justify-start gap-3">
                      {/* View Details Eye */}
                      <button
                        type="button"
                        onClick={() => onViewUser?.(user)}
                        className="w-6 h-6 flex items-center justify-center text-[#111111] rounded-md hover:bg-[#F1F5F9] cursor-pointer transition-colors"
                        title="عرض التفاصيل"
                      >
                        <Eye className="w-5 h-5" />
                      </button>

                      {/* Figma Activity Dropdown Menu Trigger */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            setMenuAnchor(e.currentTarget)
                            setActiveMenuId(isMenuOpen ? null : user.id)
                          }}
                          className="w-6 h-6 flex items-center justify-center text-[#111111] rounded-md hover:bg-[#F1F5F9] cursor-pointer transition-colors"
                          title="المزيد من الإجراءات"
                        >
                          <MoreVertical className="w-5 h-5" />
                        </button>

                        {/* Figma Node 5634:68317 Activity Dropdown */}
                        <UserActivityDropdown
                          isOpen={isMenuOpen}
                          anchor={menuAnchor}
                          onClose={closeMenu}
                          accountStatus={user.accountStatus}
                          onSendNotification={() => onSendNotification?.(user)}
                          onChangePlan={() => onChangePlan?.(user)}
                          onAddCoupon={() => onAddCoupon?.(user)}
                          onResetPassword={() => onResetPassword?.(user)}
                          onToggleSuspend={() => {
                            if (user.accountStatus === 'موقوف') {
                              onReactivateUser?.(user)
                            } else {
                              onSuspendUser?.(user)
                            }
                          }}
                          onToggleBlock={() => {
                            if (user.accountStatus === 'محظور') {
                              // D20: confirm with the reactivate dialog
                              if (onReactivateUser) onReactivateUser(user)
                              else onStatusChange?.(user, 'active')
                            } else {
                              if (onBlockUser) {
                                onBlockUser(user)
                              } else {
                                onStatusChange?.(user, 'blocked')
                              }
                            }
                          }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
