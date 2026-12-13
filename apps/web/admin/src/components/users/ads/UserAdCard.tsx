'use client'

import { useState } from 'react'
/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import type { AdminUserProperty } from '@/lib/admin-users'
import {
  categoryLabels,
  formatArabicDate,
  formatPrice,
  getAdCode,
  getAdLabel,
  getStatusBadge,
  typeLabels,
} from '@/lib/property-labels'
import { deleteReportedProperty } from '@/lib/admin-reports'
import { updateProperty } from '@/lib/admin-properties'
import ConfirmActionDialog, { ConfirmActionType } from './ConfirmActionDialog'
import FeatureAdDialog, { featuredUntilFromDuration } from './FeatureAdDialog'

// نسخ (copy) has no confirmation design and no backend API — left as a
// lightweight placeholder.
export default function UserAdCard({
  property,
  onViewDetails,
  onRefresh,
}: {
  property: AdminUserProperty
  onViewDetails: (property: AdminUserProperty) => void
  onRefresh?: () => void
}) {
  const [confirmAction, setConfirmAction] = useState<ConfirmActionType | null>(
    null,
  )
  const [showFeatureDialog, setShowFeatureDialog] = useState(false)

  async function handleUnhide() {
    try {
      await updateProperty(property.id, { isHidden: false })
      onRefresh?.()
    } catch (err) {
      console.error('Failed to unhide property:', err)
    }
  }

  const badge = getStatusBadge(property)
  const typeLabel = typeLabels[property.type] || property.type
  const categoryLabel = categoryLabels[property.category] || property.category
  const code = getAdCode(property.referenceNumber)
  const thumbnail = property.images?.[0]
  const adLabel = getAdLabel(property)

  // D29: the frame's buttons by state; republish kept for archived ads
  const isDeleted = property.status === 'DELETED'
  const isArchived =
    property.status === 'EXPIRED' || property.status === 'CLOSED'
  const isLive = !isDeleted && !isArchived && !property.isHidden

  const meta = (icon: string, text: string) => (
    <span className="flex items-center gap-1 text-[12px] font-medium leading-[1.2] text-[#6B6A6A] whitespace-nowrap">
      <img src={`/icons/${icon}.svg`} width={14} height={14} alt="" />
      {text}
    </span>
  )
  const outline =
    'h-8 flex items-center justify-center px-4 rounded-[20px] border border-[#E2E8F0] bg-white text-[14px] font-semibold leading-none text-[#111111] whitespace-nowrap cursor-pointer hover:bg-[#F8FAFC]'

  // Figma 5634:106679 (active), 5634:106682 (hidden), 5634:106680 (archived), 5634:106683 (deleted)
  return (
    <div
      className="bg-white border border-[rgba(15,23,42,0.1)] rounded-[15px] overflow-hidden w-full"
      dir="rtl"
    >
      <div className="flex gap-4 items-center p-3">
        <div className="rounded-md overflow-hidden shrink-0 size-18.75 bg-[#F1F5F9]">
          {thumbnail && (
            <img
              src={thumbnail}
              alt=""
              className="w-full h-full object-cover"
            />
          )}
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <div className="flex flex-col gap-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[14px] font-semibold leading-4.5 text-[#111111] truncate">
                {categoryLabel} {typeLabel}
                <span className="font-normal"> · </span>
                <span className="font-normal">{code}</span>
              </p>
              <span
                className={`h-5 flex items-center justify-center px-2 rounded-br-[10px] rounded-tl-lg rounded-tr-[10px] text-[12px] leading-[1.2] tracking-[-0.408px] shrink-0 ${badge.className}`}
              >
                {badge.label}
              </span>
            </div>
            <div className="flex items-center gap-3 min-w-0">
              {meta('ad-photos', `${property.images?.length || 0} صور`)}
              {property.areaSize != null &&
                meta('ad-area', `${property.areaSize}م²`)}
              <span className="min-w-0 truncate">
                {meta('ad-pin', property.location)}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex-1 min-w-0 flex items-center gap-3">
              {meta('ad-date', `نشر ${formatArabicDate(property.createdAt)}`)}
              {/* «مهتم»: people who contacted the owner about this ad */}
              {meta('ad-interest', `${property.contactsCount ?? 0} مهتم`)}
              {meta('ad-views', `${property.views} مشاهدة`)}
            </div>
            <p className="text-[15px] font-black leading-[22.5px] text-[#111111] whitespace-nowrap">
              {formatPrice(property.price)}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-[rgba(241,245,249,0.3)] border-t border-[rgba(15,23,42,0.1)] flex items-center gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => onViewDetails(property)}
          className="h-8 flex items-center justify-center px-4 rounded-[20px] border border-primary bg-primary text-[14px] font-semibold leading-none text-white whitespace-nowrap cursor-pointer hover:bg-[#1E4268]"
        >
          عرض التفاصيل
        </button>
        {property.isHidden && !isDeleted && (
          <button type="button" onClick={handleUnhide} className={outline}>
            اعادة النشر
          </button>
        )}
        {isArchived && !property.isHidden && (
          <button
            type="button"
            onClick={() => setConfirmAction('republish')}
            className={outline}
          >
            اعادة النشر
          </button>
        )}
        {isLive && (
          <button
            type="button"
            onClick={() => setConfirmAction('hide')}
            className={outline}
          >
            اخفاء
          </button>
        )}
        {/* D28: not in Figma; kept for active ads that aren't featured */}
        {isLive && property.status === 'ACTIVE' && !property.isFeatured && (
          <button
            type="button"
            onClick={() => setShowFeatureDialog(true)}
            className={outline}
          >
            تمييز
          </button>
        )}
        {!isDeleted && !isArchived && !property.isHidden && (
          <div className="flex items-center gap-[3.75px] mr-auto">
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(code)}
              className="p-[5.625px] rounded-[7.5px] cursor-pointer hover:bg-[#F1F5F9]"
              title="نسخ رقم الإعلان"
              aria-label="نسخ رقم الإعلان"
            >
              <img src="/icons/ad-copy.svg" width={16} height={16} alt="" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmAction('delete')}
              className="p-[5.625px] rounded-[7.5px] cursor-pointer hover:bg-[#FEF3F2]"
              title="حذف"
              aria-label="حذف الإعلان"
            >
              <img src="/icons/ad-delete.svg" width={16} height={16} alt="" />
            </button>
          </div>
        )}
      </div>

      {confirmAction && (
        <ConfirmActionDialog
          type={confirmAction}
          adLabel={adLabel}
          code={code}
          onClose={() => setConfirmAction(null)}
          onConfirm={async ({ reason }) => {
            setConfirmAction(null)
            try {
              if (confirmAction === 'delete') {
                await deleteReportedProperty(property.id, reason)
              } else if (confirmAction === 'hide') {
                await updateProperty(property.id, { isHidden: true })
              } else {
                await updateProperty(property.id, { status: 'ACTIVE' })
              }
              onRefresh?.()
            } catch (err) {
              console.error(`Failed to ${confirmAction} property:`, err)
            }
          }}
        />
      )}

      {showFeatureDialog && (
        <FeatureAdDialog
          adLabel={adLabel}
          code={code}
          onClose={() => setShowFeatureDialog(false)}
          onConfirm={async ({ duration }) => {
            setShowFeatureDialog(false)
            try {
              await updateProperty(property.id, {
                isFeatured: true,
                featuredUntil: featuredUntilFromDuration(duration),
              })
              onRefresh?.()
            } catch (err) {
              console.error('Failed to feature property:', err)
            }
          }}
        />
      )}
    </div>
  )
}
