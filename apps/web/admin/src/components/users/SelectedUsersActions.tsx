'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icon from Figma */
import React from 'react'

export interface SelectedUsersActionsProps {
  selectedCount: number
  onClearSelection: () => void
  onBulkNotification?: () => void
  onBulkCoupon?: () => void
  onBulkExport?: () => void
  onBulkSuspend?: () => void
  onBulkBlock?: () => void
}

export default function SelectedUsersActions({
  selectedCount,
  onClearSelection,
  onBulkNotification,
  onBulkCoupon,
  onBulkExport,
  onBulkSuspend,
  onBulkBlock,
}: SelectedUsersActionsProps) {
  if (selectedCount === 0) return null

  return (
    <div
      className="bg-[#F9FAFE] border-b border-[#ECECEC] flex items-center justify-between pt-3 pb-3.25 px-6 md:px-8 w-full select-none animate-in fade-in slide-in-from-top-1 duration-150 font-['Cairo']"
      dir="rtl"
      data-node-id="2376:74201"
      data-name="SelectedUsersActions"
    >
      {/* Right side in RTL: Count and Action Buttons */}
      <div className="flex items-center gap-4">
        <p className="font-['Cairo'] font-medium text-[#6B6A6A] text-[14px] leading-[16.5px] tracking-[0.44px] whitespace-nowrap">
          {selectedCount} محدد
        </p>

        <div className="flex items-center gap-2">
          {/* ارسال اشعار جماعي - Outline Button */}
          {onBulkNotification && (
            <button
              type="button"
              onClick={onBulkNotification}
              className="bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#111111] h-8.5 px-4 rounded-lg text-[14px] font-semibold transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap"
            >
              ارسال اشعار جماعي
            </button>
          )}

          {/* D24: not in Figma 2376:74201; opens 5634:71641 */}
          {onBulkCoupon && (
            <button
              type="button"
              onClick={onBulkCoupon}
              className="bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#111111] h-8.5 px-4 rounded-lg text-[14px] font-semibold transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap"
            >
              منح كوبون خصم
            </button>
          )}

          {/* تصدير - Outline Button */}
          {onBulkExport && (
            <button
              type="button"
              onClick={onBulkExport}
              className="bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#111111] h-8.5 px-4 rounded-lg text-[14px] font-semibold transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap"
            >
              تصدير
            </button>
          )}

          {/* ايقاف - Outline Button */}
          {onBulkSuspend && (
            <button
              type="button"
              onClick={onBulkSuspend}
              className="bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#111111] h-8.5 px-4 rounded-lg text-[14px] font-semibold transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap"
            >
              ايقاف
            </button>
          )}

          {/* حظر - Solid Red Button */}
          {onBulkBlock && (
            <button
              type="button"
              onClick={onBulkBlock}
              className="bg-[#9C1E28] hover:bg-[#851821] text-white h-8.5 px-4 rounded-lg text-[14px] font-semibold transition-colors cursor-pointer flex items-center justify-center whitespace-nowrap"
            >
              حظر
            </button>
          )}
        </div>
      </div>

      {/* Left side in RTL: Cancel Button */}
      <button
        type="button"
        onClick={onClearSelection}
        className="flex items-center gap-1 pr-1 h-10 text-[14px] font-bold leading-none text-[#3E4042] hover:text-[#111111] transition-colors cursor-pointer"
      >
        <span>إلغاء</span>
        <img src="/icons/selection-cancel.svg" alt="" width={32} height={32} />
      </button>
    </div>
  )
}
