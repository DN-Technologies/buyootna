'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { useState } from 'react'

// Reports on one ad (Figma 5634:111940 list, 5634:112267 details). Nothing
// in the mobile app reports a listing yet, so on real data the list shows
// its empty state until property reporting is added to the app.
export interface AdReportItem {
  id: string
  code: string
  reason: string
  reporterId: string | null
  reporterName: string
  reporterPhone: string
  reporterEmail: string
  timeAgo: string
  dateLabel: string
  priority: 'عاجل' | 'متوسط' | 'منخفضة'
  status: 'مفتوحة' | 'مغلقة'
  details: string
}

const priorityStyles: Record<AdReportItem['priority'], string> = {
  عاجل: 'bg-[#FEF3F2] text-[#9C1E28]',
  متوسط: 'bg-[#FFF9DA] text-[#B97500]',
  منخفضة: 'bg-[#EDEDED] text-[#344054]',
}

const statusStyles: Record<AdReportItem['status'], string> = {
  مفتوحة: 'bg-[#FEF3F2] text-[#9C1E28]',
  مغلقة: 'bg-[#F4F8EE] text-[#111111]',
}

const chip =
  'h-5 flex items-center px-2 rounded-tl-[10px] rounded-bl-[10px] rounded-tr-lg text-[12px] leading-[1.2] tracking-[-0.408px] whitespace-nowrap'

// Status first (on the right), then priority; a closed report shows only
// its status (Figma 5634:112083)
function ReportChips({ report }: { report: AdReportItem }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`${chip} ${statusStyles[report.status]}`}>
        {report.status}
      </span>
      {report.status === 'مفتوحة' && (
        <span className={`${chip} ${priorityStyles[report.priority]}`}>
          {report.priority}
        </span>
      )}
    </div>
  )
}

const menuItem =
  'w-full h-8 flex items-center text-[14px] leading-none tracking-[-0.408px] text-[#111111] text-start cursor-pointer hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-[#111111]'

function ReportRow({
  report,
  onViewDetails,
  onCloseReport,
  onAssignReport,
}: {
  report: AdReportItem
  onViewDetails: () => void
  onCloseReport: (report: AdReportItem) => void
  onAssignReport: (report: AdReportItem) => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    // Figma 5634:112057
    <div className="bg-white border-[0.5px] border-[#ECECEC] rounded-md p-[12.5px] w-full">
      <div className="flex items-start justify-between">
        <div className="flex-1 flex flex-col gap-2.5 text-right min-w-0">
          <div className="flex flex-col gap-1.5">
            <p className="text-[14px] font-medium leading-[1.2] text-[#111111] truncate">
              {report.reason}
              <span className="font-normal"> · </span>
              {report.code} #
            </p>
            <p className="text-[12px] leading-none text-[#6B6A6A]">
              <bdi>{report.reporterName}</bdi> · {report.timeAgo}
            </p>
          </div>
          <ReportChips report={report} />
        </div>

        <div className="relative w-12 pt-1 flex justify-end shrink-0">
          <button
            type="button"
            aria-label="خيارات البلاغ"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className="size-6 flex items-center justify-center rounded-full hover:bg-[#F1F5F9] cursor-pointer"
          >
            <img src="/icons/report-kebab.svg" width={24} height={24} alt="" />
          </button>
          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              {/* Figma 5634:106459 */}
              <div
                role="menu"
                className="absolute left-0 top-6 w-36.75 bg-white rounded-md px-3 py-2 flex flex-col gap-0.5 shadow-[0_4px_6px_0_rgba(130,130,130,0.2),0_0_1px_0_rgba(130,130,130,0.32)] z-20"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onViewDetails()
                  }}
                  className={menuItem}
                >
                  عرض التفاصيل
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onAssignReport(report)
                  }}
                  className={menuItem}
                >
                  اسناد لمسؤول
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={report.status === 'مغلقة'}
                  onClick={() => {
                    setMenuOpen(false)
                    onCloseReport(report)
                  }}
                  className={menuItem}
                >
                  اغلاق البلاغ
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Section({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 w-full text-right">
      <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none text-[#6B6A6A] tracking-[0.26px]">
        {label}
      </p>
      {children}
    </div>
  )
}

const divider = <div className="h-px w-full bg-[#ECECEC]" aria-hidden />

export function ReportDetailView({
  report,
  onBack,
  onCloseReport,
  onAssignReport,
  onDeleteAd,
}: {
  report: AdReportItem
  onBack: () => void
  onCloseReport: (report: AdReportItem) => void
  onAssignReport: (report: AdReportItem) => void
  onDeleteAd?: () => void
}) {
  return (
    // Figma 5634:112343
    <div className="flex flex-col h-full w-full font-['Cairo']" dir="rtl">
      <div className="border-b border-[#ECECEC] flex gap-4 items-start h-23.5 p-5 w-full shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="العودة إلى البلاغات"
          className="w-6 h-8 flex items-center justify-center pt-2 pb-0.75 shrink-0 cursor-pointer hover:opacity-70"
        >
          <img
            src="/icons/report-back.svg"
            width={14}
            height={14}
            alt=""
            className="-scale-x-100"
          />
        </button>
        <div className="flex-1 flex flex-col gap-1 min-w-0">
          <p className="text-[16px] font-bold leading-normal text-[#111111] text-right truncate">
            بلاغ # {report.code}
            <span className="font-normal"> · </span>
            {report.reason}
          </p>
          <div className="flex items-center gap-2 h-5">
            <span className="h-2.5 flex items-center text-[14px] leading-none tracking-[-0.408px] text-[#6B6A6A] whitespace-nowrap">
              {report.dateLabel}
            </span>
            <ReportChips report={report} />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="flex flex-col gap-6 px-5 py-4 w-full">
          <div className="bg-[#F9FAFE] rounded-lg p-4 flex flex-col gap-3 w-full">
            <p className="text-[13px] font-semibold leading-[16.5px] tracking-[0.44px] text-[#111111] text-right">
              مقدم البلاغ
            </p>
            <div className="flex items-center justify-between w-full gap-3">
              <div className="flex items-start gap-2 min-w-0">
                <div className="size-10 rounded-full bg-[#BEEFB9] flex items-center justify-center text-[#0F1828] text-[14.5px] font-medium shrink-0">
                  {report.reporterName.charAt(0)}
                </div>
                <div className="flex flex-col text-right min-w-0">
                  <p className="text-[16px] font-medium leading-[1.3] text-[#111111] truncate">
                    {report.reporterName}
                  </p>
                  <div className="flex items-center gap-2 h-5.75 text-[#6B6A6A] min-w-0">
                    {report.reporterEmail && (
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
                          {report.reporterEmail}
                        </span>
                      </span>
                    )}
                    {report.reporterEmail && report.reporterPhone && (
                      <span className="text-[16px]" aria-hidden>
                        ·
                      </span>
                    )}
                    {report.reporterPhone && (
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
                          {report.reporterPhone}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {report.reporterId && (
                <a
                  href={`/users/${report.reporterId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`فتح حساب ${report.reporterName}`}
                  className="shrink-0 hover:opacity-70"
                >
                  <img
                    src="/icons/report-open.svg"
                    width={20}
                    height={20}
                    alt=""
                  />
                </a>
              )}
            </div>
          </div>

          {divider}
          <Section label="سبب البلاغ">
            <p className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#111111]">
              {report.reason}
            </p>
          </Section>

          {report.details && (
            <>
              {divider}
              <Section label="التفاصيل">
                <p className="text-[14px] font-medium leading-normal tracking-[-0.408px] text-[#111111] whitespace-pre-line [text-box:trim-both_cap_alphabetic]">
                  {report.details}
                </p>
              </Section>
            </>
          )}
        </div>
      </div>

      {/* Figma 5634:112411 */}
      <div className="border-t border-[#ECECEC] flex items-center gap-3 px-5 py-4 w-full shrink-0">
        <button
          type="button"
          onClick={() => onAssignReport(report)}
          className="flex-1 h-11.5 flex items-center justify-center rounded-3xl bg-primary text-white text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-primary-dark"
        >
          اسناد لمسؤل
        </button>
        <button
          type="button"
          disabled={report.status === 'مغلقة'}
          onClick={() => onCloseReport(report)}
          className="flex-1 h-11.5 flex items-center justify-center rounded-3xl border border-[#E2E8F0] bg-white text-[#111111] text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-[#F8FAFC] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          اغلاق البلاغ
        </button>
        {onDeleteAd && (
          <button
            type="button"
            onClick={onDeleteAd}
            className="flex-1 h-11.5 flex items-center justify-center rounded-3xl border border-[#9C1E28] bg-white text-[#9C1E28] text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-[#FEF3F2]"
          >
            حذف الاعلان
          </button>
        )}
      </div>
    </div>
  )
}

export function ReportsList({
  reports,
  onSelect,
  onCloseReport,
  onAssignReport,
}: {
  reports: AdReportItem[]
  onSelect: (report: AdReportItem) => void
  onCloseReport: (report: AdReportItem) => void
  onAssignReport: (report: AdReportItem) => void
}) {
  const closedCount = reports.filter((r) => r.status === 'مغلقة').length
  const openCount = reports.length - closedCount

  return (
    // Figma 5634:112042
    <div className="flex flex-col gap-4 w-full pb-5 font-['Cairo']" dir="rtl">
      {reports.length > 0 && (
        <div className="border-b border-[#ECECEC] flex items-stretch w-full">
          {[
            { label: 'إجمالي البلاغات', value: reports.length },
            { label: 'بلاغات مفتوحة', value: openCount },
            { label: 'بلاغات مغلقة', value: closedCount },
          ].map((stat, idx) => (
            <div
              key={stat.label}
              className={`flex-1 flex flex-col gap-2.5 px-5 pt-2.5 pb-3 ${
                idx > 0 ? 'border-r border-[#ECECEC]' : ''
              }`}
            >
              <p className="text-[13px] font-medium leading-[1.2] text-[#6B6A6A] whitespace-nowrap">
                {stat.label}
              </p>
              <p className="h-2.5 flex items-center text-[14px] font-bold leading-none text-[#111111]">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {reports.length === 0 ? (
        // Figma 5634:112517: 100px under the tabs
        <div className="flex flex-col gap-3 items-center text-center w-full pt-25">
          <img src="/icons/empty-reports.svg" width={112} height={77} alt="" />
          <h3 className="text-[16px] font-bold leading-normal text-[#111111]">
            لا توجد أي بلاغات لهذا الاعلان
          </h3>
        </div>
      ) : (
        <div className="flex flex-col gap-4 w-full px-5">
          {reports.map((report) => (
            <ReportRow
              key={report.id}
              report={report}
              onViewDetails={() => onSelect(report)}
              onCloseReport={onCloseReport}
              onAssignReport={onAssignReport}
            />
          ))}
        </div>
      )}
    </div>
  )
}
