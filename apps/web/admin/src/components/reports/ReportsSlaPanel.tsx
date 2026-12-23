'use client'

import { useEffect, useState } from 'react'
import InfoTip from '@/components/activity/InfoTip'
import { AdminTrust, ReportView, fetchAdminTrust } from '@/lib/admin-reports'

const VIEWS: { key: ReportView; label: string }[] = [
  { key: 'ALL', label: 'كل البلاغات' },
  { key: 'URGENT', label: 'عاجلة' },
  { key: 'UNASSIGNED', label: 'بلا مسؤول' },
  { key: 'OLDER_12H', label: 'أقدم من 12 ساعة' },
  { key: 'OVERDUE', label: 'تجاوزت 24 ساعة' },
]

const INFO = {
  open: 'البلاغات المفتوحة الآن حسب عمرها. عند 12 ساعة بلا مسؤول يصل بريد لفريق البلاغات، وعند 20 ساعة يصل بريد للمالك (مرة لكل بلاغ).',
  close: 'للبلاغات التي أُغلقت (حُلّت أو رُفضت) في آخر 30 يوماً: الوسيط من وصول البلاغ إلى إغلاقه، ونسبة ما أُغلق خلال 24 ساعة (إرشادات Apple 1.2).',
  verify: 'طلبات توثيق الشركات: الوسيط من الإرسال إلى المراجعة في آخر 30 يوماً، والمنتظر الآن وأقدمه. والمكاتب: المنتظر الآن وأقدمه (لا يُسجَّل وقت مراجعتها).',
}

const hrs = (v: number | null) => (v === null ? '—' : `${v} س`)
const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`)

function Box({ title, info, children }: { title: string; info: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-60 flex-1 flex-col gap-2 rounded-lg border border-[#ECECEC] bg-white p-4">
      <p className="flex items-center gap-1.5 text-[14px] font-medium text-[#6B6A6A]">
        {title}
        <InfoTip text={info} />
      </p>
      {children}
    </div>
  )
}

/**
 * The 24-hour promise on «البلاغات» (super-admin plan P1-4, behind
 * admin-v2-trust): open reports by age, how fast they're closed, the
 * verification queues, and the saved queue views.
 */
export function ReportsSlaPanel({ view, onViewChange }: { view: ReportView; onViewChange: (v: ReportView) => void }) {
  const [data, setData] = useState<AdminTrust | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    fetchAdminTrust()
      .then(setData)
      .catch(() => setError(true))
  }, [])
  const o = data?.reports.open

  return (
    <div className="space-y-4">
      {error && <p className="text-[13px] text-red-600">تعذر تحميل أرقام المهلة.</p>}
      {data && o && (
        <div className="flex flex-wrap gap-4">
          <Box title="المفتوح الآن حسب العمر" info={INFO.open}>
            <div className="flex flex-wrap gap-2 text-[13px]">
              <span className="rounded-full bg-[#E7F8F1] px-2.5 py-1 text-[#0E9F6E]">أقل من 12 س: {o.byAge.under12}</span>
              <span className="rounded-full bg-[rgba(245,184,70,0.15)] px-2.5 py-1 text-[#8A5A00]">12–20 س: {o.byAge.from12}</span>
              <span className="rounded-full bg-[#FDECEC] px-2.5 py-1 text-[#E5484D]">20–24 س: {o.byAge.from20}</span>
              <span className="rounded-full bg-[#E5484D] px-2.5 py-1 font-bold text-white">تجاوز 24 س: {o.byAge.over24}</span>
            </div>
            <span className="text-[12px] text-[#A0A0A0]">
              بلا مسؤول: {o.unassigned} · الأقدم: {hrs(o.oldestHours)}
            </span>
          </Box>
          <Box title="سرعة الإغلاق (30 يوماً)" info={INFO.close}>
            <div className="flex items-baseline gap-4">
              <span className="text-[22px] font-bold text-[#111111]">{pct(data.reports.withinSla.current)}</span>
              <span className="text-[13px] text-[#6B6A6A]">خلال 24 ساعة</span>
            </div>
            <span className="text-[12px] text-[#A0A0A0]">
              الوسيط {hrs(data.reports.medianHoursToClose.current)} · أُغلق {data.reports.closed.current} · قبلها{' '}
              {pct(data.reports.withinSla.previous)}
            </span>
          </Box>
          <Box title="التوثيق" info={INFO.verify}>
            <span className="text-[13px] text-[#111111]">
              الشركات: الوسيط {hrs(data.verifications.company.medianHoursToReview.current)} · ينتظر{' '}
              {data.verifications.company.pending} (الأقدم {hrs(data.verifications.company.oldestPendingHours)})
            </span>
            <span className="text-[13px] text-[#111111]">
              المكاتب: ينتظر {data.verifications.office.pending} (الأقدم {hrs(data.verifications.office.oldestPendingHours)})
            </span>
          </Box>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            onClick={() => onViewChange(v.key)}
            className={`h-8 rounded-full border px-4 text-[13px] font-bold ${
              view === v.key ? 'border-primary bg-primary text-white' : 'border-[#ECECEC] bg-white text-[#111111]'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>
    </div>
  )
}
