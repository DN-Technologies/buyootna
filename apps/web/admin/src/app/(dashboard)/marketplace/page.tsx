'use client'

import { useEffect, useMemo, useState } from 'react'

import PageHeader from '@/components/PageHeader'
import ActivityChart from '@/components/activity/ActivityChart'
import InfoTip from '@/components/activity/InfoTip'
import { useAdminAccess } from '@/components/access/AdminAccessContext'
import { kuwaitToday, shiftDay } from '@/lib/admin-activity'
import { AdminMarketplace, CloseReason, Compared, PlacesLevel, fetchAdminMarketplace } from '@/lib/admin-marketplace'
import { categoryLabels as baseCategoryLabels, typeLabels } from '@/lib/property-labels'

// The categories the shared labels don't name yet
const categoryLabels: Record<string, string> = {
  HOUSE: 'بيت',
  PRIVATE: 'سكن خاص',
  COASTAL: 'ساحلي',
  ...baseCategoryLabels,
}

const RANGES = [
  { days: 7, label: '7 أيام' },
  { days: 30, label: '30 يوماً' },
  { days: 90, label: '90 يوماً' },
]

const REASON_LABEL: Record<CloseReason, string> = {
  SOLD: 'تم البيع',
  RENTED: 'تم التأجير',
  EXCHANGED: 'تم التبديل',
  OTHER: 'أُغلق بلا صفقة',
}

// ⓘ on every number: what it counts and where it comes from
const DEF = {
  liveNow: 'إعلانات منشورة الآن (حالتها نشط وغير مخفية). من جدول الإعلانات، لحظياً.',
  published: 'إعلانات نُشرت في المدة، حسب تاريخ النشر بتوقيت الكويت (حتى ما أُخفي أو أُغلق بعدها).',
  deals: 'إعلانات أغلقها أصحابها بصفقة (بيع أو تأجير أو تبديل) في المدة، حسب تاريخ الإغلاق.',
  closings: 'كل الإعلانات المغلقة في المدة، مع ما أُغلق بلا صفقة.',
  daysToClose: 'الوسيط من تاريخ نشر الإعلان إلى إغلاقه بصفقة، للإعلانات المغلقة في المدة، بالأيام.',
  priceDrops: 'مرات خفض السعر في المدة (السعر الجديد أقل من القديم)، وعدد الإعلانات التي خُفض سعرها. رفع السعر لا يُعدّ.',
  favorites: 'مرات حفظ إعلان في المفضلة في المدة.',
  alerts: 'تنبيهات بحث جديدة في المدة، وعدد التنبيهات المفعّلة الآن، ومرات تطابق إعلان مع تنبيه.',
  searches: 'عمليات البحث لا تُسجَّل بعد: تأتي مع أحداث الخادم (المرحلة P2-2).',
  requests: 'طلبات الشركات التي أُنشئت في المدة، وكم منها وصله عرض، وقُبل، وأُنهي. الوسيط: من إنشاء الطلب إلى أول عرض، بالساعات.',
  offers: 'عروض أرسلتها الشركات على الطلبات في المدة.',
  byType: 'الإعلانات المنشورة الآن حسب نوع العملية والفئة.',
  chart: 'إعلانات نُشرت وأُغلقت يومياً بتوقيت الكويت. اليوم الحالي حتى الآن.',
  liveChart: 'عدد الإعلانات المنشورة كما كان في نهاية كل يوم، من اللقطة الليلية (03:30). لا لقطة لليوم الحالي ولا للأيام قبل إطلاقها.',
  places: 'لكل محافظة (أو منطقة): المنشور الآن، وما نُشر في المدة، ومشاهدات الإعلانات المنشورة في المدة (عدّاد تراكمي منذ نشرها، لا مشاهدات المدة وحدها)، والمحادثات التي بدأت على إعلانات فيها في المدة، والإغلاقات في المدة.',
} as const

const fmt = (v: number) => v.toLocaleString('en-US')

function Change({ c }: { c: Compared }) {
  if (c.changePct === null)
    return c.current > 0 ? (
      <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 text-[12px] font-bold text-[#3B82F6]">جديد</span>
    ) : null
  const up = c.changePct >= 0
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[12px] font-bold ${up ? 'bg-[#E7F8F1] text-[#0E9F6E]' : 'bg-[#FDECEC] text-[#E5484D]'}`}
      dir="ltr"
    >
      {up ? '+' : ''}
      {c.changePct}%
    </span>
  )
}

function Card({ title, info, children }: { title: string; info: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-55 flex-1 flex-col gap-2 rounded-lg border border-[#ECECEC] bg-white p-4" dir="rtl">
      <p className="flex items-center gap-1.5 text-[14px] font-medium text-[#6B6A6A]">
        {title}
        <InfoTip text={info} />
      </p>
      {children}
    </div>
  )
}

function Stat({ title, info, c, note }: { title: string; info: string; c: Compared; note?: string }) {
  return (
    <Card title={title} info={info}>
      <div className="flex items-center gap-3">
        <span className="text-[24px] font-bold text-[#111111]">{fmt(c.current)}</span>
        <Change c={c} />
      </div>
      <span className="text-[12px] text-[#A0A0A0]">
        قبلها: {fmt(c.previous)}
        {note ? ` · ${note}` : ''}
      </span>
    </Card>
  )
}

function Bars({ rows }: { rows: { label: string; value: number; note?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <div className="flex flex-col gap-2">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2 text-[13px]">
          <span className="w-32 shrink-0 text-[#111111]">{r.label}</span>
          <span className="flex h-2.5 flex-1 overflow-hidden rounded-full bg-[#F1F1F1]">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="w-24 shrink-0 text-left font-bold text-[#111111]" dir="ltr">
            {fmt(r.value)}
            {r.note && <span className="font-normal text-[#A0A0A0]"> {r.note}</span>}
          </span>
        </div>
      ))}
      {rows.length === 0 && <p className="text-[13px] text-[#A0A0A0]">لا شيء</p>}
    </div>
  )
}

/**
 * «السوق» (super-admin plan P1-3, behind `admin-v2-analytics`): supply and
 * demand from the tables that exist. Read only; internal accounts left out.
 */
export default function MarketplacePage() {
  const { flag } = useAdminAccess()
  const enabled = flag('admin-v2-analytics')
  const [rangeDays, setRangeDays] = useState(30)
  const [level, setLevel] = useState<PlacesLevel>('governorate')
  const [data, setData] = useState<AdminMarketplace | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return
    const to = kuwaitToday()
    setError(null)
    fetchAdminMarketplace({ from: shiftDay(to, -(rangeDays - 1)), to, places: level })
      .then(setData)
      .catch(() => setError('تعذر تحميل أرقام السوق.'))
  }, [rangeDays, level, enabled])

  const days = useMemo(() => data?.days ?? [], [data])

  if (!enabled)
    return (
      <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
        <PageHeader breadcrumbs={['الرئيسية', 'السوق']} title="السوق" showExport={false} />
        <p className="text-[14px] text-[#6B6A6A]">هذه الصفحة غير مفعّلة بعد.</p>
      </div>
    )

  const s = data?.supply
  const d = data?.demand
  const q = data?.requests
  const funnel = q
    ? [
        { label: 'طلبات', value: q.created.current },
        { label: 'وصلها عرض', value: q.withOffer },
        { label: 'قُبل فيها عرض', value: q.accepted },
        { label: 'أُنهيت', value: q.completed },
      ]
    : []

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'السوق']}
        title="السوق"
        subtitle="العرض والطلب من البيانات الموجودة: الإعلانات والإغلاقات والأسعار والمفضلة والتنبيهات وطلبات الشركات. بتوقيت الكويت؛ الحسابات الداخلية مستبعدة."
        showExport={false}
      />

      <div className="flex rounded-xl border border-[#ECECEC] bg-white p-1 w-fit">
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

      {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}
      {!data && !error && <p className="text-[14px] text-[#6B6A6A]">جارٍ التحميل…</p>}

      {data && s && d && q && (
        <>
          <h2 className="text-[18px] font-bold text-[#111111]">العرض</h2>
          <div className="flex flex-wrap gap-4">
            <Card title="منشور الآن" info={DEF.liveNow}>
              <span className="text-[24px] font-bold text-[#111111]">{fmt(s.liveNow)}</span>
            </Card>
            <Stat title="نُشر في المدة" info={DEF.published} c={s.published} />
            <Stat title="أُغلق بصفقة" info={DEF.deals} c={s.deals} note={`كل الإغلاقات ${fmt(s.closings.current)}`} />
            <Card title="مدة البيع (الوسيط)" info={DEF.daysToClose}>
              <span className="text-[24px] font-bold text-[#111111]">
                {s.medianDaysToClose.current === null ? '—' : `${s.medianDaysToClose.current} يوم`}
              </span>
              <span className="text-[12px] text-[#A0A0A0]">
                قبلها: {s.medianDaysToClose.previous === null ? '—' : `${s.medianDaysToClose.previous} يوم`}
              </span>
            </Card>
            <Stat title="خفض السعر" info={DEF.priceDrops} c={s.priceDrops} note={`إعلانات ${fmt(s.priceDropListings)}`} />
          </div>

          <div className="flex flex-wrap gap-4">
            <Card title="المنشور الآن حسب النوع" info={DEF.byType}>
              <Bars rows={s.liveByType.map((x) => ({ label: typeLabels[x.key] ?? x.key, value: x.value }))} />
            </Card>
            <Card title="المنشور الآن حسب الفئة" info={DEF.byType}>
              <Bars rows={s.liveByCategory.slice(0, 8).map((x) => ({ label: categoryLabels[x.key] ?? x.key, value: x.value }))} />
            </Card>
            <Card title="الإغلاق حسب السبب" info={DEF.closings}>
              <Bars
                rows={(Object.keys(REASON_LABEL) as CloseReason[]).map((k) => ({
                  label: REASON_LABEL[k],
                  value: s.closingsByReason[k].current,
                  note: `قبلها ${fmt(s.closingsByReason[k].previous)}`,
                }))}
              />
            </Card>
          </div>

          <ActivityChart
            title="النشر والإغلاق يومياً"
            subtitle={DEF.chart}
            days={days.map((x) => x.day)}
            series={[
              { key: 'published', label: 'نُشر', color: '#3B82F6', values: days.map((x) => x.published) },
              { key: 'closings', label: 'أُغلق', color: '#E5484D', values: days.map((x) => x.closings) },
            ]}
          />
          <ActivityChart
            title="المنشور في نهاية كل يوم"
            subtitle={DEF.liveChart}
            days={days.map((x) => x.day)}
            series={[{ key: 'live', label: 'منشور', color: '#15304D', values: days.map((x) => x.live) }]}
          />

          <h2 className="text-[18px] font-bold text-[#111111]">الطلب</h2>
          <div className="flex flex-wrap gap-4">
            <Stat title="حفظ في المفضلة" info={DEF.favorites} c={d.favorites} />
            <Stat
              title="تنبيهات بحث جديدة"
              info={DEF.alerts}
              c={d.alertsCreated}
              note={`مفعّلة الآن ${fmt(d.alertsActive)} · تطابقات ${fmt(d.alertMatches.current)}`}
            />
            <Card title="عمليات البحث" info={DEF.searches}>
              <span className="text-[24px] font-bold text-[#A0A0A0]">قريباً</span>
              <span className="text-[12px] text-[#A0A0A0]">لا تُسجَّل بعد</span>
            </Card>
            <Stat title="عروض الشركات" info={DEF.offers} c={q.offersSent} />
          </div>

          <Card title="طلبات الشركات: من الطلب إلى الإنهاء" info={DEF.requests}>
            <div className="flex flex-col gap-2">
              {funnel.map((f, i) => {
                const base = funnel[0].value
                const prev = i > 0 ? funnel[i - 1].value : null
                return (
                  <div key={f.label} className="flex items-center gap-3 text-[13px]">
                    <span className="w-32 shrink-0 text-[#111111]">{f.label}</span>
                    <span className="flex h-6 flex-1 overflow-hidden rounded-md bg-[#F1F1F1]">
                      <span
                        className="block h-full rounded-md bg-primary"
                        style={{ width: `${base > 0 ? (f.value / base) * 100 : 0}%` }}
                      />
                    </span>
                    <span className="w-48 shrink-0">
                      <b className="text-[#111111]">{fmt(f.value)}</b>
                      {prev !== null && prev > 0 && (
                        <span className="text-[#A0A0A0]"> · {Math.round((f.value / prev) * 100)}% من الخطوة السابقة</span>
                      )}
                    </span>
                  </div>
                )
              })}
              <span className="text-[12px] text-[#A0A0A0]">
                أول عرض بعد (الوسيط): {q.medianHoursToFirstOffer === null ? '—' : `${q.medianHoursToFirstOffer} ساعة`} · الطلبات قبلها:{' '}
                {fmt(q.created.previous)}
              </span>
            </div>
          </Card>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-1.5 text-[18px] font-bold text-[#111111]">
                المناطق
                <InfoTip text={DEF.places} />
              </h2>
              <div className="flex rounded-xl border border-[#ECECEC] bg-white p-1">
                {(
                  [
                    ['governorate', 'المحافظات'],
                    ['area', 'المناطق'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLevel(key)}
                    className={`h-8 rounded-lg px-4 text-[13px] font-bold ${level === key ? 'bg-primary text-white' : 'text-[#111111]'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[#ECECEC] bg-white">
              <table className="w-full min-w-200 text-[14px]">
                <thead className="border-b border-[#ECECEC] bg-[#F8FAFC] text-[13px] text-[#6B6A6A]">
                  <tr>
                    <th className="px-4 py-3 text-right font-bold">{data.places.level === 'area' ? 'المنطقة' : 'المحافظة'}</th>
                    {data.places.level === 'area' && <th className="px-4 py-3 text-right font-bold">المحافظة</th>}
                    <th className="px-4 py-3 text-right font-bold">منشور الآن</th>
                    <th className="px-4 py-3 text-right font-bold">نُشر في المدة</th>
                    <th className="px-4 py-3 text-right font-bold">مشاهداتها</th>
                    <th className="px-4 py-3 text-right font-bold">محادثات</th>
                    <th className="px-4 py-3 text-right font-bold">إغلاقات</th>
                  </tr>
                </thead>
                <tbody>
                  {data.places.rows.map((r) => (
                    <tr key={r.id ?? 'none'} className="border-b border-[#ECECEC] last:border-0 text-[#111111]">
                      <td className="px-4 py-3 font-bold">{r.name ?? 'بدون موقع'}</td>
                      {data.places.level === 'area' && <td className="px-4 py-3">{r.governorate ?? '—'}</td>}
                      <td className="px-4 py-3">{fmt(r.live)}</td>
                      <td className="px-4 py-3">{fmt(r.published)}</td>
                      <td className="px-4 py-3">{fmt(r.views)}</td>
                      <td className="px-4 py-3">{fmt(r.chats)}</td>
                      <td className="px-4 py-3">{fmt(r.closings)}</td>
                    </tr>
                  ))}
                  {data.places.rows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-[13px] text-[#A0A0A0]">
                        لا توجد إعلانات
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {data.places.level === 'area' && (
              <p className="text-[12px] text-[#A0A0A0]">أنشط 100 منطقة فقط، حسب المنشور الآن.</p>
            )}
          </section>

          <p className="text-[12px] text-[#A0A0A0]">
            المقارنة مع <span dir="ltr">{data.previousFrom}</span> – <span dir="ltr">{data.previousTo}</span>. حسابات داخلية مستبعدة:{' '}
            {data.excludedAccounts} (المشرفون، حسابات مراجعة App Store، أرقام الاختبار).
          </p>
        </>
      )}
    </div>
  )
}
