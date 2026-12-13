'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icon from Figma */
import type { AdminUserProperty } from '@/lib/admin-users'
import {
  categoryLabels,
  formatArabicDate,
  getAdCode,
  getStatusBadge,
  typeLabels,
} from '@/lib/property-labels'

export type AdDetailTab = 'details' | 'reports'

const tabs: { id: AdDetailTab; label: string }[] = [
  { id: 'details', label: 'التفاصيل' },
  { id: 'reports', label: 'البلاغات' },
]

export default function AdDetailHeader({
  property,
  activeTab,
  onTabChange,
  onClose,
}: {
  property: AdminUserProperty
  activeTab: AdDetailTab
  onTabChange: (tab: AdDetailTab) => void
  onClose: () => void
}) {
  const typeLabel = typeLabels[property.type] || property.type
  const categoryLabel = categoryLabels[property.category] || property.category
  const code = getAdCode(property.referenceNumber)

  const badge = getStatusBadge(property)

  return (
    <div className="bg-white flex flex-col w-full font-['Cairo']" dir="rtl">
      <div className="border-b border-[#ECECEC] flex gap-1.5 items-start h-23.5 p-5 w-full">
        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <p className="text-[16px] font-bold leading-normal text-[#111111] truncate w-full text-right">
            {categoryLabel} {typeLabel} في {property.location}
            <span className="font-normal"> · </span>
            {code}
          </p>
          <div className="flex items-center gap-2 h-5">
            <span className="h-2.5 flex items-center text-[14px] leading-none tracking-[-0.408px] text-[#6B6A6A]">
              نشر {formatArabicDate(property.createdAt)}
            </span>
            {/* Figma's «مجاني» chip waits on phase 2: nothing records whether
                an ad used the free credit or a bundle */}
            {(property.status === 'DELETED' || property.isHidden || property.isFeatured) && (
              <span
                className={`h-5 flex items-center px-2 rounded-tl-[10px] rounded-bl-[10px] rounded-tr-lg text-[12px] font-medium leading-[1.2] tracking-[-0.408px] ${badge.className}`}
              >
                {badge.label}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="size-8 flex items-center justify-center rounded-full hover:bg-[#F1F5F9] shrink-0 cursor-pointer"
        >
          <img src="/icons/sheet-close.svg" width={32} height={32} alt="" />
        </button>
      </div>

      <div className="border-b border-[#EBECEE] flex items-baseline gap-2.5 px-3">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className="flex flex-col h-11 items-center justify-between pt-3.5 cursor-pointer"
            >
              <span
                className={`px-2.5 text-[14px] whitespace-nowrap ${
                  isActive
                    ? 'font-bold text-primary'
                    : 'font-normal text-[#6B6A6A]'
                }`}
              >
                {tab.label}
              </span>
              <div
                className={`h-0.5 w-full rounded-t-md ${
                  isActive ? 'bg-primary' : 'bg-transparent'
                }`}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}
