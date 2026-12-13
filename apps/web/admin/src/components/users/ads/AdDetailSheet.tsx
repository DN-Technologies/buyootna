'use client'

import { useCallback, useEffect, useState } from 'react'
import AdDetailHeader, { AdDetailTab } from './AdDetailHeader'
import AdDetailInfo from './AdDetailInfo'
import { AdReportItem, ReportDetailView, ReportsList } from './AdReportsTab'
import AssignReportDialog from './AssignReportDialog'
import ReportActionToast, { ToastState } from './ReportActionToast'
import ConfirmActionDialog, { ConfirmActionType } from './ConfirmActionDialog'
import { AD_ACTION_SUCCESS, runAdAction } from './runAdAction'
import FeatureAdDialog, { featuredUntilFromDuration } from './FeatureAdDialog'
import type { AdminUserProperty } from '@/lib/admin-users'
import { formatArabicDate, getAdCode, getAdLabel } from '@/lib/property-labels'
import {
  AdminModerator,
  AdminReportRow,
  fetchPropertyReports,
  updateReport,
} from '@/lib/admin-reports'
import { updateProperty } from '@/lib/admin-properties'
import { AD_TAB_PRIORITY_LABEL, AD_TAB_STATUS_LABEL } from '@/lib/report-labels'
import { formatRelativeArabicTime } from '@/lib/admin-dashboard'

function toAdReportItem(row: AdminReportRow): AdReportItem {
  return {
    id: row.id,
    code: row.reportNumber,
    reason: row.reason,
    reporterId: row.submittedBy?.id ?? null,
    reporterName: row.submittedBy?.name || 'مستخدم بيوتنا',
    reporterPhone: row.submittedBy?.phone || '',
    reporterEmail: row.submittedBy?.email || '',
    timeAgo: formatRelativeArabicTime(row.createdAt),
    dateLabel: formatArabicDate(row.createdAt),
    priority: AD_TAB_PRIORITY_LABEL[row.priority],
    status: AD_TAB_STATUS_LABEL[row.status],
    details: row.description || '',
  }
}

export default function AdDetailSheet({
  property,
  onClose,
  onRefresh,
}: {
  property: AdminUserProperty
  onClose: () => void
  onRefresh?: () => void
}) {
  const [activeTab, setActiveTab] = useState<AdDetailTab>('details')
  const [reports, setReports] = useState<AdReportItem[]>([])
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null)
  const [assigningReport, setAssigningReport] = useState<AdReportItem | null>(
    null,
  )
  const [toast, setToast] = useState<ToastState | null>(null)
  const [confirmAction, setConfirmAction] = useState<ConfirmActionType | null>(
    null,
  )
  const [showFeatureDialog, setShowFeatureDialog] = useState(false)

  const adLabel = getAdLabel(property)
  const code = getAdCode(property.referenceNumber)
  const isExpiredOrClosed =
    property.status === 'EXPIRED' || property.status === 'CLOSED'

  const selectedReport = reports.find((r) => r.id === selectedReportId) || null

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const loadReports = useCallback(async () => {
    try {
      const rows = await fetchPropertyReports(property.id)
      setReports(rows.map(toAdReportItem))
    } catch (err) {
      console.error('Failed to load property reports:', err)
    }
  }, [property.id])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  async function handleCloseReport(report: AdReportItem) {
    try {
      await updateReport(report.id, { status: 'RESOLVED' })
      setToast({ message: 'تم وضع علامة تم الحل (مغلق) للبلاغ بنجاح.' })
      setSelectedReportId(null)
      await loadReports()
    } catch (err) {
      console.error('Failed to close report:', err)
      setToast({ message: 'حدث خطأ أثناء إغلاق البلاغ.' })
    }
  }

  async function handleConfirmAssign(admin: AdminModerator) {
    const report = assigningReport
    if (!report) return
    try {
      await updateReport(report.id, { assignedAdminId: admin.id })
      setAssigningReport(null)
      setToast({ message: `تم اسناد البلاغ إلى ${admin.name} بنجاح.` })
      await loadReports()
    } catch (err) {
      console.error('Failed to assign report:', err)
      setToast({ message: 'حدث خطأ أثناء اسناد البلاغ.' })
    }
  }

  const outlineBtn =
    'flex-1 h-11.5 flex items-center justify-center rounded-3xl border border-[#E2E8F0] bg-white text-[#111111] text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-[#F8FAFC]'

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div
        className="absolute inset-y-0 right-0 w-full max-w-125 bg-white flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label="تفاصيل الإعلان"
      >
        {toast && (
          <ReportActionToast toast={toast} onDismiss={() => setToast(null)} />
        )}

        {selectedReport ? (
          <ReportDetailView
            report={selectedReport}
            onBack={() => setSelectedReportId(null)}
            onCloseReport={handleCloseReport}
            onAssignReport={setAssigningReport}
            onDeleteAd={() => setConfirmAction('delete')}
          />
        ) : (
          <>
            <AdDetailHeader
              property={property}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onClose={onClose}
            />

            <div className="flex-1 overflow-y-auto">
              {activeTab === 'details' ? (
                <AdDetailInfo property={property} />
              ) : (
                <ReportsList
                  reports={reports}
                  onSelect={(report) => setSelectedReportId(report.id)}
                  onCloseReport={handleCloseReport}
                  onAssignReport={setAssigningReport}
                />
              )}
            </div>

            {/* A deleted ad has no actions (Figma 5634:111393) */}
            {property.status !== 'DELETED' && (
            <div
              className="border-t border-[#ECECEC] flex items-center gap-3 px-5 py-4 w-full font-['Cairo']"
              dir="rtl"
            >
              {property.isHidden ? (
                // Figma 5634:111760: a hidden ad only goes back live
                <button
                  type="button"
                  onClick={() => setConfirmAction('republish')}
                  className="flex-1 h-11.5 flex items-center justify-center rounded-3xl bg-primary text-white text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-primary-dark"
                >
                  اعادة النشر
                </button>
              ) : (
              <>
              {/* Figma 5634:111389; buttons by state as the cards (D29) */}
              {isExpiredOrClosed ? (
                <button
                  type="button"
                  onClick={() => setConfirmAction('republish')}
                  className={outlineBtn}
                >
                  اعادة النشر
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmAction('hide')}
                  className={outlineBtn}
                >
                  اخفاء
                </button>
              )}

              {/* D28: not in Figma; kept for active ads that aren't featured */}
              {activeTab === 'details' &&
                property.status === 'ACTIVE' &&
                !property.isHidden &&
                !property.isFeatured && (
                  <button
                    type="button"
                    onClick={() => setShowFeatureDialog(true)}
                    className={outlineBtn}
                  >
                    تمييز
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setConfirmAction('delete')}
                  className="flex-1 h-11.5 flex items-center justify-center rounded-3xl border border-[#9C1E28] bg-white text-[#9C1E28] text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-[#FEF3F2]"
                >
                  حذف
                </button>
              </>
              )}
            </div>
            )}
          </>
        )}
      </div>

      {assigningReport && (
        <AssignReportDialog
          onClose={() => setAssigningReport(null)}
          onConfirm={handleConfirmAssign}
        />
      )}

      {confirmAction && (
        <ConfirmActionDialog
          type={confirmAction}
          adLabel={adLabel}
          referenceNumber={property.referenceNumber}
          onClose={() => setConfirmAction(null)}
          onConfirm={async (payload) => {
            await runAdAction(property, confirmAction, payload)
            setConfirmAction(null)
            onRefresh?.()
            if (confirmAction === 'delete') {
              onClose()
              return
            }
            setSelectedReportId(null)
            setToast({ message: AD_ACTION_SUCCESS[confirmAction] })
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
              setToast({ message: 'تم تمييز الإعلان بنجاح.' })
              onRefresh?.()
            } catch (err) {
              console.error('Failed to feature property:', err)
              setToast({ message: 'حدث خطأ أثناء تمييز الإعلان.' })
            }
          }}
        />
      )}
    </div>
  )
}
