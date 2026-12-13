'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { UserReportItem } from './UserReportsTabContent'
import AssignReportDialog from '@/components/users/ads/AssignReportDialog'
import ReportActionToast from '@/components/users/ads/ReportActionToast'
import { AdminModerator, updateReport } from '@/lib/admin-reports'

export interface ReportDetailDrawerProps {
  open: boolean
  onClose: () => void
  report: UserReportItem | null
  onAssign?: (report: UserReportItem) => void
  onCloseReport?: (report: UserReportItem) => void
}

const statusBadgeStyles: Record<UserReportItem['status'], string> = {
  مفتوحة: 'bg-[#FEF3F2] text-[#9C1E28]',
  معلقة: 'bg-[#FFF9DA] text-[#B97500]',
  مغلقة: 'bg-[#F4F8EE] text-[#111111]',
}

const priorityBadgeStyles: Record<
  NonNullable<UserReportItem['priority']>,
  string
> = {
  منخفضة: 'bg-[#EDEDED] text-[#344054]',
  متوسطة: 'bg-[#FFF9DA] text-[#B97500]',
  عالية: 'bg-[#FEF3F2] text-[#9C1E28]',
}

export default function ReportDetailDrawer({
  open,
  onClose,
  report,
  onAssign,
  onCloseReport,
}: ReportDetailDrawerProps) {
  const [assignModalOpen, setAssignModalOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const dismissToast = useCallback(() => setToastMessage(null), [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (open) {
      document.addEventListener('keydown', onKeyDown)
    }
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open || !report) return null

  const isClosed = report.status === 'مغلقة'

  const handleAssignModerator = async (moderator: AdminModerator) => {
    setAssignModalOpen(false)
    try {
      await updateReport(report.id, { assignedAdminId: moderator.id })
      onAssign?.(report)
      setToastMessage(`تم اسناد البلاغ إلى ${moderator.name} بنجاح.`)
    } catch (err) {
      console.error('Failed to assign report:', err)
      setToastMessage('حدث خطأ أثناء اسناد البلاغ.')
    }
  }

  const handleCloseReportAction = () => {
    onCloseReport?.(report)
    setToastMessage('تم وضع علامة تم الحل (مغلق) للبلاغ بنجاح.')
  }

  const code = report.code.replace(/\s*#\s*$/, '')
  const chip =
    'h-5 flex items-center px-2 rounded-tl-[10px] rounded-bl-[10px] rounded-tr-lg text-[12px] font-medium leading-[1.2] whitespace-nowrap'
  const label =
    'h-2.5 flex items-center text-[13px] font-semibold leading-none tracking-[0.26px] text-[#6B6A6A]'
  const divider = <div className="h-px w-full bg-[#ECECEC]" aria-hidden />

  return (
    <div className="fixed inset-0 z-50 font-['Cairo'] flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Figma 5634:109716 (open) / 5634:109565 (closed: no buttons) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="تفاصيل البلاغ"
        className="relative bg-white w-full max-w-125 h-full z-10 flex flex-col text-right"
        dir="rtl"
      >
        <div className="border-b border-[#ECECEC] flex gap-1.5 items-start p-5 shrink-0">
          <div className="flex-1 flex flex-col gap-1 min-w-0">
            <p className="text-[16px] font-bold leading-normal text-[#111111] truncate">
              بلاغ رقم # {code}
              <span className="font-normal"> · </span>
              {report.title}
            </p>
            <div className="flex items-center gap-2 h-5">
              <span className="h-2.5 flex items-center text-[14px] leading-none tracking-[-0.408px] text-[#6B6A6A] whitespace-nowrap">
                <bdi>{report.submitter}</bdi>&nbsp;· {report.date}
              </span>
              <span className={`${chip} ${statusBadgeStyles[report.status]}`}>
                {report.status}
              </span>
              {!isClosed && report.priority && (
                <span
                  className={`${chip} ${priorityBadgeStyles[report.priority]}`}
                >
                  {report.priority}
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

        <div className="flex-1 overflow-y-auto">
          <div className="flex flex-col gap-6 px-5 py-4">
            <div className="bg-[#F9FAFE] rounded-lg p-4 flex flex-col gap-3">
              <p className="text-[13px] font-semibold leading-[16.5px] tracking-[0.44px] text-[#111111]">
                مقدم البلاغ
              </p>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-2 min-w-0">
                  <div className="size-10 rounded-full bg-[#BEEFB9] flex items-center justify-center text-[#0F1828] text-[14.5px] font-medium shrink-0">
                    {report.submitter.charAt(0)}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <p className="text-[16px] font-medium leading-[1.3] text-[#111111] truncate">
                      {report.submitter}
                    </p>
                    <div className="flex items-center gap-2 h-5.75 text-[#6B6A6A] min-w-0">
                      {report.submitterEmail && (
                        <span className="flex items-center gap-1 min-w-0">
                          <span className="size-4 flex items-center justify-center shrink-0">
                            <img
                              src="/icons/header-mail.svg"
                              width={14.3333}
                              height={10.3333}
                              alt=""
                            />
                          </span>
                          <span
                            className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] truncate"
                            dir="ltr"
                          >
                            {report.submitterEmail}
                          </span>
                        </span>
                      )}
                      {report.submitterEmail && report.submitterPhone && (
                        <span className="text-[16px]" aria-hidden>
                          ·
                        </span>
                      )}
                      {report.submitterPhone && (
                        <span className="flex items-center gap-1 shrink-0">
                          <img
                            src="/icons/report-mobile.svg"
                            width={16}
                            height={16}
                            alt=""
                          />
                          <span
                            className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px]"
                            dir="ltr"
                          >
                            {report.submitterPhone}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {report.submitterId && (
                  <Link
                    href={`/users/${report.submitterId}`}
                    aria-label={`فتح حساب ${report.submitter}`}
                    className="shrink-0 hover:opacity-70"
                  >
                    <img
                      src="/icons/report-open.svg"
                      width={20}
                      height={20}
                      alt=""
                    />
                  </Link>
                )}
              </div>
            </div>

            {divider}
            <div className="flex flex-col gap-3">
              <p className={label}>سبب البلاغ</p>
              <p className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#111111]">
                {report.title}
              </p>
            </div>

            {report.details && (
              <>
                {divider}
                <div className="flex flex-col gap-3">
                  <p className={label}>التفاصيل</p>
                  <p className="text-[14px] font-medium leading-normal tracking-[-0.408px] text-[#111111] whitespace-pre-line [text-box:trim-both_cap_alphabetic]">
                    {report.details}
                  </p>
                </div>
              </>
            )}
            {/* No «مرفقات»: reports carry no attachments yet */}
          </div>
        </div>

        {!isClosed && (
          <div className="border-t border-[#ECECEC] flex items-center gap-3 px-5 py-4 shrink-0">
            <button
              type="button"
              onClick={() => setAssignModalOpen(true)}
              className="flex-1 h-11.5 flex items-center justify-center rounded-3xl bg-primary text-white text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-primary-dark"
            >
              اسناد لمسؤل
            </button>
            <button
              type="button"
              onClick={handleCloseReportAction}
              className="flex-1 h-11.5 flex items-center justify-center rounded-3xl border border-[#E2E8F0] bg-white text-[#111111] text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-[#F8FAFC]"
            >
              اغلاق البلاغ
            </button>
          </div>
        )}
      </div>

      {/* Figma 5634:112766 / 112862 (shared with the ad reports) */}
      {assignModalOpen && (
        <AssignReportDialog
          onClose={() => setAssignModalOpen(false)}
          onConfirm={handleAssignModerator}
        />
      )}

      {/* Figma 5634:112819 */}
      {toastMessage && (
        <ReportActionToast
          toast={{ message: toastMessage }}
          onDismiss={dismissToast}
          placement="page"
        />
      )}
    </div>
  )
}
