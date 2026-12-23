'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import PageHeader from '@/components/PageHeader'
import ActivityChart from '@/components/activity/ActivityChart'
import InfoTip from '@/components/activity/InfoTip'
import StackedBars from '@/components/overview/StackedBars'
import { AdminOverview, OverviewKpi, fetchAdminOverview } from '@/lib/admin-overview'
import { kuwaitToday, shiftDay } from '@/lib/admin-activity'
import { ATTENTION_TEXT, KPI_TEXT, PRODUCT_TEXT, SECTION_TEXT } from '@/lib/overview-definitions'

const RANGES = [
  { days: 7, label: '7 أيام' },
  { days: 28, label: '28 يوماً' },
  { days: 90, label: '90 يوماً' },
]

const ARABIC_MONTHS = ['يناير', 'فبراير', 'مارس', 'ابريل', 'مايو', 'يونيو', 'يوليو', 'اغسطس', 'سبتمبر', 'اكتوبر', 'نوفمبر', 'ديسمبر']

function formatValue(k: OverviewKpi, v: number | null): string {
  if (v === null) return '—'
  if (k.unit === 'kwd') return `${v.toLocaleString('en-US', { maximumFractionDigits: 3 })} د.ك`
  return v.toLocaleString('en-US', { maximumFractionDigits: 1 })
}

// No baseline: «جديد» when there is something now, nothing when both are
// empty; never 0% or ∞ (P0-4)
function Change({ k, comparing }: { k: OverviewKpi; comparing: boolean }) {
  if (!comparing) return null
  if (k.previous === null) {
    return <span className="text-[12px] text-[#A0A0A0]">لا توجد بيانات للمقارنة</span>
  }
  if (k.changePct === null) {
    return k.value ? (
      <span className="rounded-full bg-[rgba(18,194,129,0.1)] px-2 py-0.5 text-[12px] font-bold text-[#018B1B]">جديد</span>
    ) : null
  }
  const up = k.changePct > 0
  const flat = k.changePct === 0
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[12px] font-bold ${
        flat ? 'bg-[#F5F5F5] text-[#6B6A6A]' : up ? 'bg-[rgba(18,194,129,0.1)] text-[#018B1B]' : 'bg-[#FEF3F2] text-[#9C1E28]'
      }`}
      dir="ltr"
    >
      {up ? '+' : ''}
      {k.changePct}%
    </span>
  )
}

/**
 * «لوحة التحكم» v2 (super-admin plan F1, P1-1), behind admin-v2-overview:
 * what needs attention, six cards against the period before, active users,
 * revenue by product and weekly lifecycle. Complete Kuwait days, from the
 * nightly rollup. The verification and registration rows stay below it.
 */
export default function ExecutiveOverview({ adminName }: { adminName?: string }) {
  const [rangeDays, setRangeDays] = useState(28)
  const [comparing, setComparing] = useState(true)
  const [data, setData] = useState<AdminOverview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const to = shiftDay(kuwaitToday(), -1)
    setError(null)
    fetchAdminOverview({ from: shiftDay(to, -(rangeDays - 1)), to, compare: comparing ? 'previous' : 'none' })
      .then(setData)
      .catch(() => setError('تعذر تحميل نظرة المنصة.'))
  }, [rangeDays, comparing, attempt])

  const lifecycleSegments = [
    { key: 'new', label: 'جدد', color: '#12C281' },
    { key: 'returning', label: 'عائدون', color: '#15304D' },
    { key: 'resurrecting', label: 'مستعادون', color: '#3B82F6' },
    { key: 'dormant', label: 'خاملون', color: '#F04438' },
  ]

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية']}
        title={adminName ? `مرحبا ${adminName} !` : 'مرحبا !'}
        subtitle="هل المنصة تنمو وتربح وآمنة؟ أيام كاملة بتوقيت الكويت، دون الحسابات الداخلية."
        showExport={false}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-[#ECECEC] bg-white p-1">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              onClick={() => setRangeDays(r.days)}
              className={`h-8 rounded-lg px-4 text-[13px] font-bold ${rangeDays === r.days ? 'bg-primary text-white' : 'text-[#111111]'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#ECECEC] bg-white px-3 h-10 text-[13px] font-bold text-[#111111]">
          <input type="checkbox" checked={comparing} onChange={(e) => setComparing(e.target.checked)} />
          مقارنة بالمدة السابقة
        </label>
        {data && (
          <span className="text-[12px] text-[#6B6A6A]" dir="rtl">
            {data.from} إلى {data.to}
            {data.compareFrom && ` · مقارنة بـ ${data.compareFrom} إلى ${data.compareTo}`}
          </span>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span>{error}</span>
          <button onClick={() => setAttempt((n) => n + 1)} className="rounded bg-primary px-3 py-1 text-xs font-semibold text-white">
            إعادة المحاولة
          </button>
        </div>
      )}
      {!data && !error && <p className="text-[14px] text-[#6B6A6A]">جارٍ التحميل…</p>}

      {data && (
        <>
          {data.rollup.missingDays.length > 0 && (
            <div className="rounded-xl border border-[#F5B846] bg-[rgba(245,184,70,0.1)] px-4 py-3 text-[13px] font-medium text-[#8A5A00]">
              {data.rollup.lastDay
                ? `بعض أيام المدة لم تُجمَّع بعد (${data.rollup.missingDays.length} يوم). التجميع يعمل كل ليلة الساعة 3:30 بتوقيت الكويت.`
                : 'لم يعمل التجميع الليلي بعد. يعمل الساعة 3:30 بتوقيت الكويت، وبعد كل تشغيل للخادم بنصف دقيقة.'}
            </div>
          )}

          {/* Row 1: needs attention */}
          <div className="rounded-2xl border border-[#ECECEC] bg-white p-4">
            <p className="mb-3 text-[14px] font-bold text-[#111111]">يحتاج انتباهك</p>
            <div className="flex flex-wrap gap-3">
              {data.attention.map((a) =>
                a.count === null ? (
                  <span key={a.key} className="rounded-xl border border-dashed border-[#ECECEC] px-3 py-2 text-[13px] text-[#A0A0A0]">
                    {ATTENTION_TEXT[a.key]}: قريباً
                  </span>
                ) : (
                  <Link
                    key={a.key}
                    href={a.href ?? '#'}
                    className={`rounded-xl border px-3 py-2 text-[13px] font-bold ${
                      a.count > 0 ? 'border-[#F04438] bg-[#FEF3F2] text-[#9C1E28]' : 'border-[#ECECEC] text-[#6B6A6A]'
                    }`}
                  >
                    {ATTENTION_TEXT[a.key]}: {a.count.toLocaleString('en-US')}
                  </Link>
                ),
              )}
            </div>
          </div>

          {/* Row 2: six cards, each with its definition and source */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.kpis.map((k) => (
              <div key={k.key} className="flex flex-col gap-2 rounded-lg border border-[#ECECEC] bg-white p-4" data-testid={`kpi-${k.key}`}>
                <p className="flex items-center gap-1.5 text-[14px] font-medium text-[#6B6A6A]">
                  {KPI_TEXT[k.key].title}
                  <InfoTip text={`${KPI_TEXT[k.key].definition} المصدر: ${KPI_TEXT[k.key].source}`} />
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[24px] font-bold text-[#111111]">{formatValue(k, k.value)}</span>
                  <Change k={k} comparing={comparing} />
                </div>
                {comparing && k.previous !== null && (
                  <span className="text-[12px] text-[#A0A0A0]">المدة السابقة: {formatValue(k, k.previous)}</span>
                )}
              </div>
            ))}
          </div>

          {/* Row 3: active users and revenue by product */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <ActivityChart
              title="الحسابات النشطة"
              subtitle={SECTION_TEXT.activeUsers}
              days={data.activeUsers.days}
              series={[
                { key: 'dau', label: 'يومياً', color: '#3B82F6', values: data.activeUsers.dau },
                { key: 'dau7', label: 'متوسط 7 أيام', color: '#F5B846', values: data.activeUsers.dau7 },
              ]}
            />
            <StackedBars
              title="الإيرادات حسب المنتج (12 شهراً)"
              info={SECTION_TEXT.revenueByProduct}
              segments={(Object.keys(PRODUCT_TEXT) as (keyof typeof PRODUCT_TEXT)[]).map((key) => ({ key, ...PRODUCT_TEXT[key] }))}
              columns={data.revenueByProduct.map((m) => ({
                label: ARABIC_MONTHS[Number(m.month.slice(5, 7)) - 1],
                values: m.byProduct,
              }))}
              format={(v) => `${v.toLocaleString('en-US', { maximumFractionDigits: 3 })} د.ك`}
            />
          </div>

          {/* Row 4: lifecycle (the marketplace mini-funnel needs P2 tracking) */}
          <StackedBars
            title="دورة حياة المستخدمين (أسبوعياً)"
            info={SECTION_TEXT.lifecycle}
            segments={lifecycleSegments}
            columns={data.lifecycle.map((w) => ({
              label: w.weekStart.slice(5),
              values: { new: w.new, returning: w.returning, resurrecting: w.resurrecting, dormant: -w.dormant },
              muted: !w.complete,
              note: w.complete ? undefined : 'قبل اكتمال السجل',
            }))}
            format={(v) => Math.abs(v).toLocaleString('en-US')}
          />

          <p className="text-[12px] text-[#6B6A6A]">
            آخر تجميع: {data.rollup.lastDay ?? '—'} · السجل اليومي يبدأ {data.rollup.activityHistoryStartsOn ?? '—'}
            {data.excludedAccounts > 0 && ` · دون ${data.excludedAccounts.toLocaleString('en-US')} حساب داخلي`}
          </p>
        </>
      )}
    </div>
  )
}
