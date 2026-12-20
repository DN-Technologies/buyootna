'use client'

import { useEffect, useMemo, useState } from 'react'

import PageHeader from '@/components/PageHeader'
import ActivityChart from '@/components/activity/ActivityChart'
import InfoTip from '@/components/activity/InfoTip'
import {
  AdminActivity,
  ActivityDayPoint,
  fetchAdminActivity,
  kuwaitToday,
  shiftDay,
} from '@/lib/admin-activity'

type Unit = 'accounts' | 'personas'

const RANGES = [
  { days: 7, label: '7 أيام' },
  { days: 30, label: '30 يوماً' },
  { days: 90, label: '90 يوماً' },
]

const UNIT_LABEL: Record<Unit, string> = {
  accounts: 'الحسابات',
  personas: 'الملفات',
}

// ⓘ on every number: what it counts and where it comes from
const DEFINITIONS = {
  unit: {
    accounts:
      'الحساب = مستخدم واحد (رقم هاتف واحد) مهما كان عدد ملفاته. هذا ما يُقصد عادة بـ«المستخدمين».',
    personas:
      'الملف = كل هوية داخل الحساب (فرد، شركة، مكتب، مزود خدمة) تُعدّ وحدها: حساب له ملف فرد وملف شركة نشطان يُعدّ مرتين.',
  },
  dau: 'النشطون يومياً: من أرسل طلباً واحداً على الأقل مسجّلاً دخوله، أو فتح التطبيق (اتصال المحادثات)، في ذلك اليوم بتوقيت الكويت (من منتصف الليل إلى منتصف الليل).',
  wau: 'النشطون أسبوعياً: من نشط في أي يوم من آخر 7 أيام حتى هذا اليوم (متداول). لا يظهر قبل أن يكتمل 7 أيام من السجل.',
  mau: 'النشطون شهرياً: من نشط في أي يوم من آخر 28 يوماً حتى هذا اليوم (متداول). لا يظهر قبل أن يكتمل 28 يوماً من السجل.',
  stickiness: 'الالتصاق = النشطون يومياً ÷ النشطون شهرياً: كم يوماً من الشهر يعود المستخدم في المتوسط (30% تقارب 9 أيام من 28).',
  new: 'جدد: نشطوا في اليوم نفسه الذي أُنشئ فيه الحساب (أو الملف) بتوقيت الكويت.',
  returning: 'عائدون: نشطوا في هذا اليوم، وأُنشئ حسابهم (أو ملفهم) قبله.',
  byType: 'عدد الملفات النشطة في اليوم حسب نوعها.',
} as const

const fmt = (v: number | null) => (v === null ? '—' : v.toLocaleString('en-US'))
const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`)

function Kpi({ title, value, info, note }: { title: string; value: string; info: string; note?: string }) {
  return (
    <div className="bg-white border border-[#ECECEC] rounded-lg p-4 flex flex-col gap-2 flex-1 min-w-55 select-none" dir="rtl">
      <p className="flex items-center gap-1.5 font-['Cairo'] font-medium text-[14px] leading-[1.2] text-[#6B6A6A]">
        {title}
        <InfoTip text={info} />
      </p>
      <span className="font-['Cairo'] font-bold text-[24px] leading-[1.4] text-[#111111]">{value}</span>
      {note && <span className="font-['Cairo'] text-[12px] text-[#A0A0A0]">{note}</span>}
    </div>
  )
}

function Th({ children, info }: { children: React.ReactNode; info?: string }) {
  return (
    <th className="px-4 py-3 text-right font-['Cairo'] text-[13px] font-bold text-[#6B6A6A] whitespace-nowrap">
      <span className="inline-flex items-center gap-1.5">
        {children}
        {info && <InfoTip text={info} />}
      </span>
    </th>
  )
}

/**
 * «النشاط اليومي»: daily / weekly / monthly active users, from the
 * ActivityDay history the API writes (Kuwait days). Read only.
 */
export default function ActivityPage() {
  const [rangeDays, setRangeDays] = useState(30)
  const [unit, setUnit] = useState<Unit>('accounts')
  const [data, setData] = useState<AdminActivity | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const to = kuwaitToday()
    setError(null)
    fetchAdminActivity({ from: shiftDay(to, -(rangeDays - 1)), to })
      .then(setData)
      .catch(() => setError('تعذر تحميل النشاط اليومي.'))
  }, [rangeDays])

  const days = useMemo(() => data?.days ?? [], [data])
  const latest: ActivityDayPoint | undefined = days[days.length - 1]
  const u = (d: ActivityDayPoint) => d[unit]

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'النشاط اليومي']}
        title="النشاط اليومي"
        subtitle="من استخدم بيوتنا كل يوم، بتوقيت الكويت. حسابات المشرفين مستبعدة من كل الأرقام."
        showExport={false}
      />

      <div className="rounded-xl border border-[#F5B846] bg-[rgba(245,184,70,0.1)] px-4 py-3 text-[13px] font-medium text-[#8A5A00]">
        {data?.historyStartsOn
          ? `السجل يبدأ يوم ${data.historyStartsOn}، يوم إطلاق هذه الميزة. لا توجد أرقام قبله: آخر ظهور للمستخدم كان يُستبدل كل مرة فلا يوجد ما يُسترجع.`
          : 'السجل يبدأ يوم إطلاق هذه الميزة، ولا توجد أرقام قبله: آخر ظهور للمستخدم كان يُستبدل كل مرة فلا يوجد ما يُسترجع. لم يُسجَّل أي نشاط بعد.'}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-xl border border-[#ECECEC] bg-white p-1">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              onClick={() => setRangeDays(r.days)}
              className={`h-8 rounded-lg px-4 text-[13px] font-bold ${
                rangeDays === r.days ? 'bg-primary text-white' : 'text-[#111111]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 rounded-xl border border-[#ECECEC] bg-white p-1">
          {(Object.keys(UNIT_LABEL) as Unit[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setUnit(key)}
              className={`h-8 rounded-lg px-4 text-[13px] font-bold ${
                unit === key ? 'bg-primary text-white' : 'text-[#111111]'
              }`}
            >
              {UNIT_LABEL[key]}
            </button>
          ))}
          <span className="px-2">
            <InfoTip text={`${DEFINITIONS.unit.accounts} ${DEFINITIONS.unit.personas}`} />
          </span>
        </div>
      </div>

      {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}
      {!data && !error && <p className="text-[14px] text-[#6B6A6A]">جارٍ التحميل…</p>}

      {data && latest && (
        <>
          <div className="flex flex-wrap gap-4">
            <Kpi
              title={`النشطون اليوم (${UNIT_LABEL[unit]})`}
              value={fmt(u(latest).dau)}
              info={DEFINITIONS.dau}
              note={latest.partialDay ? 'اليوم لم ينتهِ بعد' : latest.day}
            />
            <Kpi title="النشطون أسبوعياً" value={fmt(u(latest).wau)} info={DEFINITIONS.wau} note={latest.wauComplete ? undefined : 'السجل أقصر من 7 أيام'} />
            <Kpi title="النشطون شهرياً" value={fmt(u(latest).mau)} info={DEFINITIONS.mau} note={latest.mauComplete ? undefined : 'السجل أقصر من 28 يوماً'} />
            <Kpi title="الالتصاق" value={pct(u(latest).stickiness)} info={DEFINITIONS.stickiness} />
          </div>

          <ActivityChart
            title={`النشطون (${UNIT_LABEL[unit]})`}
            subtitle="يومياً وأسبوعياً وشهرياً، بتوقيت الكويت"
            days={days.map((d) => d.day)}
            series={[
              { key: 'dau', label: 'يومياً', color: '#3B82F6', values: days.map((d) => u(d).dau) },
              { key: 'wau', label: 'أسبوعياً', color: '#12C281', values: days.map((d) => u(d).wau) },
              { key: 'mau', label: 'شهرياً', color: '#F5B846', values: days.map((d) => u(d).mau) },
            ]}
          />

          <div className="overflow-x-auto rounded-2xl border border-[#ECECEC] bg-white">
            <table className="w-full min-w-200">
              <thead className="border-b border-[#ECECEC] bg-[#F8FAFC]">
                <tr>
                  <Th>اليوم</Th>
                  <Th info={DEFINITIONS.dau}>يومياً</Th>
                  <Th info={DEFINITIONS.wau}>أسبوعياً</Th>
                  <Th info={DEFINITIONS.mau}>شهرياً</Th>
                  <Th info={DEFINITIONS.stickiness}>الالتصاق</Th>
                  <Th info={DEFINITIONS.new}>جدد</Th>
                  <Th info={DEFINITIONS.returning}>عائدون</Th>
                  {unit === 'personas' && <Th info={DEFINITIONS.byType}>فرد / شركة / مكتب / مزود</Th>}
                </tr>
              </thead>
              <tbody>
                {[...days].reverse().map((d) => (
                  <tr key={d.day} className="border-b border-[#ECECEC] last:border-0 text-[14px] text-[#111111]">
                    <td className="px-4 py-3 whitespace-nowrap" dir="ltr">
                      {d.day}
                      {d.partialDay && <span className="mr-2 text-[12px] text-[#A0A0A0]">(حتى الآن)</span>}
                    </td>
                    {d.hasData ? (
                      <>
                        <td className="px-4 py-3 font-bold">{fmt(u(d).dau)}</td>
                        <td className="px-4 py-3">{fmt(u(d).wau)}</td>
                        <td className="px-4 py-3">{fmt(u(d).mau)}</td>
                        <td className="px-4 py-3">{pct(u(d).stickiness)}</td>
                        <td className="px-4 py-3">{fmt(u(d).new)}</td>
                        <td className="px-4 py-3">{fmt(u(d).returning)}</td>
                        {unit === 'personas' && (
                          <td className="px-4 py-3 whitespace-nowrap">
                            {d.personas.byType
                              ? `${d.personas.byType.INDIVIDUAL} / ${d.personas.byType.COMPANY} / ${d.personas.byType.OFFICE} / ${d.personas.byType.PROVIDER}`
                              : '—'}
                          </td>
                        )}
                      </>
                    ) : (
                      <td colSpan={unit === 'personas' ? 7 : 6} className="px-4 py-3 text-[13px] text-[#A0A0A0]">
                        لا توجد بيانات: قبل بدء السجل
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
