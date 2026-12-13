'use client'

import { useCallback, useEffect, useState } from 'react'
/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import ReportDetailDrawer from './ReportDetailDrawer'
import AssignUserReportDialog, { AdminOption } from './AssignUserReportDialog'
import {
  AdminReportRow,
  fetchUserReports,
  updateReport,
} from '@/lib/admin-reports'
import {
  USER_TAB_PRIORITY_LABEL,
  USER_TAB_STATUS_LABEL,
} from '@/lib/report-labels'

export interface UserReportItem {
  id: string
  code: string
  title: string
  submitter: string
  submitterId?: string
  submitterEmail?: string
  submitterPhone?: string
  date: string
  status: 'مفتوحة' | 'معلقة' | 'مغلقة'
  priority?: 'منخفضة' | 'متوسطة' | 'عالية'
  details?: string
}

const MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
]

// «12 يوليو 09:30 ص» as the frame (the year only when not this year)
function reportTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const year =
    d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`
  const h = d.getHours()
  const hh = String(h % 12 === 0 ? 12 : h % 12).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${year} ${hh}:${mm} ${h < 12 ? 'ص' : 'م'}`
}

const chip =
  'h-5 flex items-center px-2 rounded-tl-[10px] rounded-bl-[10px] rounded-tr-lg text-[12px] font-medium leading-[1.2] whitespace-nowrap'

const menuItem =
  'w-full h-8 flex items-center text-[14px] leading-none tracking-[-0.408px] text-[#111111] text-start cursor-pointer hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-[#111111]'

function toUserReportItem(row: AdminReportRow): UserReportItem {
  return {
    id: row.id,
    code: `${row.reportNumber} #`,
    title: row.reason,
    submitter: row.submittedBy?.name || 'مستخدم بيوتنا',
    submitterId: row.submittedBy?.id,
    submitterEmail: row.submittedBy?.email || undefined,
    submitterPhone: row.submittedBy?.phone || undefined,
    date: reportTime(row.createdAt),
    status: USER_TAB_STATUS_LABEL[row.status],
    priority: USER_TAB_PRIORITY_LABEL[row.priority],
    details: row.description || undefined,
  }
}

// Figma 5634:107809's chips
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

interface UserReportsTabContentProps {
  userId: string
  identityId?: string
}

export default function UserReportsTabContent({
  userId,
  identityId,
}: UserReportsTabContentProps) {
  const [reports, setReports] = useState<UserReportItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)
  const [selectedReport, setSelectedReport] = useState<UserReportItem | null>(
    null,
  )
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [reportForAssign, setReportForAssign] = useState<UserReportItem | null>(
    null,
  )
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const loadReports = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetchUserReports(userId, { limit: 50, identityId })
      setReports(res.data.map(toUserReportItem))
    } catch (err) {
      console.error('Failed to load user reports:', err)
    } finally {
      setLoading(false)
    }
  }, [userId, identityId])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  const openCount = reports.filter((r) => r.status === 'مفتوحة').length
  const closedCount = reports.filter((r) => r.status === 'مغلقة').length
  const totalCount = reports.length

  const handleCloseReport = async (report: UserReportItem) => {
    try {
      await updateReport(report.id, { status: 'RESOLVED' })
      setToastMessage('تم وضع علامة تم الحل (مغلق) للبلاغ بنجاح.')
      setSelectedReport(null)
      await loadReports()
    } catch (err) {
      console.error('Failed to close report:', err)
      setToastMessage('حدث خطأ أثناء إغلاق البلاغ.')
    }
  }

  if (loading) {
    return (
      <div
        className="bg-white border border-[#ECECEC] rounded-xl flex items-center justify-center py-16 px-6 text-center w-full min-h-80 font-['Cairo']"
        dir="rtl"
      >
        <span className="text-[14px] font-medium text-[#6B6A6A]">
          جارٍ التحميل...
        </span>
      </div>
    )
  }

  if (reports.length === 0) {
    /* Node 4043:133410: 0-State View */
    return (
      <div
        className="bg-white border border-[#ECECEC] rounded-xl flex flex-col items-center justify-center py-16 px-6 text-center w-full min-h-80 font-['Cairo']"
        dir="rtl"
      >
        <div className="size-16 rounded-full bg-[#F8FAFC] border border-[#ECECEC] flex items-center justify-center mb-4 text-[#111111]">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h3 className="text-[18px] font-bold text-[#111111] mb-2">
          لا توجد بلاغات
        </h3>
        <p className="text-[14px] font-medium text-[#6B6A6A] max-w-md leading-relaxed">
          ستظهر البلاغات المقدمة هنا في حال تواجدها.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 w-full font-['Cairo']" dir="rtl">
      {/* Toast Notification (Node 4043:136729) */}
      {toastMessage && (
        <div className="bg-white border border-[#15A72B] rounded-xl p-4 flex items-center justify-between gap-4 shadow-sm w-full">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#15A72B] shrink-0" />
            <span className="text-[15px] font-medium text-[#111111]">
              {toastMessage}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-primary font-bold text-[15px] hover:underline cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Figma 5634:107809: the counts, a line under them */}
      <div className="-mx-6 md:-mx-8 px-6 md:px-8 pb-4 border-b border-[#ECECEC] flex items-stretch gap-4">
        {[
          {
            label: 'إجمالي البلاغات',
            value: totalCount,
            className: 'bg-[rgba(255,157,6,0.05)] border-[rgba(254,154,0,0.2)]',
          },
          {
            label: 'بلاغات مفتوحة',
            value: openCount,
            className:
              'bg-[rgba(43,127,255,0.05)] border-[rgba(43,127,255,0.2)]',
          },
          {
            label: 'بلاغات مغلقة',
            value: closedCount,
            className: 'bg-[rgba(241,245,249,0.5)] border-[#ECECEC]',
          },
        ].map((c) => (
          <div
            key={c.label}
            className={`flex-1 rounded-lg border px-4 py-3 flex flex-col gap-3 text-right ${c.className}`}
          >
            <p className="text-[14px] font-medium leading-[1.2] tracking-[-0.408px] text-[#6B6A6A]">
              {c.label}
            </p>
            <p className="h-3 flex items-center text-[16px] font-bold leading-none text-[#111111]">
              {c.value}
            </p>
          </div>
        ))}
      </div>

      {/* Figma 5634:107809: report cards, three to a row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
        {reports.map((report) => (
          <div
            key={report.id}
            className="bg-white border-[0.5px] border-[#ECECEC] rounded-md p-[16.5px] flex items-start justify-between"
          >
            <div className="flex-1 flex flex-col gap-3.5 text-right min-w-0">
              <div className="flex flex-col gap-1.75">
                <p className="text-[16px] font-semibold leading-[1.2] text-[#111111] truncate">
                  {report.title}
                  <span className="font-normal"> · </span>
                  {report.code}
                </p>
                <p className="text-[13px] leading-none text-[#6B6A6A]">
                  <bdi>{report.submitter}</bdi> · {report.date}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`${chip} ${statusBadgeStyles[report.status]}`}>
                  {report.status}
                </span>
                {/* A closed report shows only its status */}
                {report.status !== 'مغلقة' && report.priority && (
                  <span
                    className={`${chip} ${priorityBadgeStyles[report.priority]}`}
                  >
                    {report.priority}
                  </span>
                )}
              </div>
            </div>

            <div className="relative w-12 pt-1 flex justify-end shrink-0">
              {activeMenuId === report.id && (
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setActiveMenuId(null)}
                />
              )}
              <button
                type="button"
                aria-label="خيارات البلاغ"
                aria-haspopup="menu"
                aria-expanded={activeMenuId === report.id}
                onClick={() =>
                  setActiveMenuId((prev) =>
                    prev === report.id ? null : report.id,
                  )
                }
                className="size-6 flex items-center justify-center rounded-full hover:bg-[#F1F5F9] cursor-pointer"
              >
                <img
                  src="/icons/report-kebab.svg"
                  width={24}
                  height={24}
                  alt=""
                />
              </button>
              {activeMenuId === report.id && (
                // Figma 5634:106466
                <div
                  role="menu"
                  className="absolute left-0 top-6 w-36.75 bg-white rounded-md px-3 py-2 flex flex-col gap-0.5 shadow-[0_4px_6px_0_rgba(130,130,130,0.2),0_0_1px_0_rgba(130,130,130,0.32)] z-20"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSelectedReport(report)
                      setActiveMenuId(null)
                    }}
                    className={menuItem}
                  >
                    عرض التفاصيل
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setReportForAssign(report)
                      setAssignDialogOpen(true)
                      setActiveMenuId(null)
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
                      handleCloseReport(report)
                      setActiveMenuId(null)
                    }}
                    className={menuItem}
                  >
                    اغلاق البلاغ
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Drawer */}
      <ReportDetailDrawer
        open={!!selectedReport}
        onClose={() => setSelectedReport(null)}
        report={selectedReport}
        onAssign={() => loadReports()}
        onCloseReport={handleCloseReport}
      />

      {/* Assign Dialog (Nodes 4043:136666, 4043:136676, 4043:136772) */}
      <AssignUserReportDialog
        open={assignDialogOpen}
        onClose={() => {
          setAssignDialogOpen(false)
          setReportForAssign(null)
        }}
        onAssignSuccess={async (admin: AdminOption) => {
          if (!reportForAssign) return
          try {
            await updateReport(reportForAssign.id, {
              assignedAdminId: admin.id,
            })
            setToastMessage(`تم إسناد البلاغ للمشرف ${admin.name} بنجاح.`)
            await loadReports()
          } catch (err) {
            console.error('Failed to assign report:', err)
            setToastMessage('حدث خطأ أثناء اسناد البلاغ.')
          }
          setReportForAssign(null)
        }}
      />
    </div>
  )
}
