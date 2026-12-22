'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

import PageHeader from '@/components/PageHeader'
import InfoTip from '@/components/activity/InfoTip'
import { useAdminAccess } from '@/components/access/AdminAccessContext'
import { kuwaitToday, shiftDay } from '@/lib/admin-activity'
import { AdminRevenue, RevenueProduct, fetchAdminRevenue } from '@/lib/admin-revenue'

const RANGES = [
  { days: 30, label: '30 يوماً' },
  { days: 90, label: '90 يوماً' },
  { days: 365, label: 'سنة' },
]

const PRODUCT: Record<RevenueProduct, { label: string; color: string }> = {
  AD_PLAN: { label: 'باقات الإعلانات', color: '#3B82F6' },
  FEATURE_AD: { label: 'تمييز الإعلانات', color: '#F5B846' },
  COMPANY_PLAN: { label: 'اشتراكات الشركات', color: '#12C281' },
}
const PRODUCTS = Object.keys(PRODUCT) as RevenueProduct[]

const INFO = {
  revenue: 'مجموع الفواتير المدفوعة (PAID) حسب يوم الدفع بتوقيت الكويت، بالدينار. تُقارن بالمدة نفسها قبلها.',
  paying: 'عدد الملفات (فرد، شركة، مكتب) التي دفعت فاتورة واحدة على الأقل في المدة.',
  average: 'الإيرادات ÷ عدد الفواتير المدفوعة في المدة.',
  discount: 'مجموع الخصم على الفواتير المدفوعة في المدة (السعر الأصلي − المدفوع).',
  trials: 'الشركات التي بدأت فترتها التجريبية في المدة، وكم منها اشترت باقة بعدها (حتى اليوم). الوسيط: الأيام من بداية التجربة إلى أول باقة مدفوعة.',
  allTime: 'كل الفواتير منذ البداية بلا أي استبعاد: هي نفس أرقام «الاشتراكات والفواتير».',
  internal: 'استبعاد حسابات المشرفين وحسابات مراجعة App Store وأرقام الاختبار. عند تفعيله قد تقل أرقام المدة عن «الاشتراكات والفواتير».',
}

const kd = (v: number | null) =>
  v === null ? '—' : `${v.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} د.ك`
const num = (v: number) => v.toLocaleString('en-US')
const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`)
const change = (c: number | null, cur: number) =>
  c === null ? (cur > 0 ? 'جديد' : '—') : `${c > 0 ? '+' : ''}${c}%`

function Kpi({ title, value, info, note }: { title: string; value: string; info: string; note?: string }) {
  return (
    <div className="flex min-w-55 flex-1 flex-col gap-2 rounded-lg border border-[#ECECEC] bg-white p-4">
      <p className="flex items-center gap-1.5 text-[14px] font-medium text-[#6B6A6A]">
        {title}
        <InfoTip text={info} />
      </p>
      <span className="text-[22px] font-bold text-[#111111]">{value}</span>
      {note && <span className="text-[12px] text-[#A0A0A0]">{note}</span>}
    </div>
  )
}

function Card({ title, info, children }: { title: string; info?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[#ECECEC] bg-white p-5">
      <p className="mb-4 flex items-center gap-1.5 text-[16px] font-bold text-[#111111]">
        {title}
        {info && <InfoTip text={info} />}
      </p>
      {children}
    </div>
  )
}

/** «الإيرادات» (super-admin plan P1-5, behind admin-v2-analytics). Read only. */
export default function RevenuePage() {
  const { flag } = useAdminAccess()
  const [rangeDays, setRangeDays] = useState(30)
  const [excludeInternal, setExcludeInternal] = useState(false)
  const [data, setData] = useState<AdminRevenue | null>(null)
  const [error, setError] = useState<string | null>(null)
  const enabled = flag('admin-v2-analytics')

  useEffect(() => {
    if (!enabled) return
    const to = kuwaitToday()
    setError(null)
    fetchAdminRevenue({ from: shiftDay(to, -(rangeDays - 1)), to, excludeInternal })
      .then(setData)
      .catch(() => setError('تعذر تحميل الإيرادات.'))
  }, [enabled, rangeDays, excludeInternal])

  if (!enabled)
    return <p className="p-6 text-right text-[14px] text-[#6B6A6A]" dir="rtl">هذه الصفحة غير مفعّلة لحسابك.</p>

  const k = data?.kpis
  const monthMax = Math.max(1, ...(data?.months.map((m) => m.total) ?? [0]))
  const planMax = Math.max(1, ...(data?.byPlan.map((p) => p.amount) ?? [0]))

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'الإيرادات']}
        title="الإيرادات"
        subtitle="الفواتير المدفوعة بالدينار الكويتي، حسب يوم الدفع بتوقيت الكويت."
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
        <label className="flex items-center gap-2 rounded-xl border border-[#ECECEC] bg-white px-3 py-2 text-[13px] font-bold text-[#111111]">
          <input type="checkbox" checked={excludeInternal} onChange={(e) => setExcludeInternal(e.target.checked)} />
          استبعاد الحسابات الداخلية
          <InfoTip text={INFO.internal} />
        </label>
      </div>

      {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}
      {!data && !error && <p className="text-[14px] text-[#6B6A6A]">جارٍ التحميل…</p>}

      {data && k && (
        <>
          <div className="flex flex-wrap gap-4">
            <Kpi title="الإيرادات" value={kd(k.revenue.current)} info={INFO.revenue} note={`${change(k.revenue.changePct, k.revenue.current)} · قبلها ${kd(k.revenue.previous)}`} />
            <Kpi title="فواتير مدفوعة" value={num(k.paidInvoices.current)} info={INFO.revenue} note={`قبلها ${num(k.paidInvoices.previous)}`} />
            <Kpi title="ملفات دفعت" value={num(k.payingAccounts.current)} info={INFO.paying} note={`قبلها ${num(k.payingAccounts.previous)}`} />
            <Kpi title="متوسط الفاتورة" value={kd(k.averageInvoice.current)} info={INFO.average} note={`قبلها ${kd(k.averageInvoice.previous)}`} />
            <Kpi title="الخصم الممنوح" value={kd(k.discountGiven.current)} info={INFO.discount} note={`قبلها ${kd(k.discountGiven.previous)}`} />
            <Kpi
              title="من التجربة إلى الدفع"
              value={pct(data.trials.current.rate)}
              info={INFO.trials}
              note={`${data.trials.current.converted} من ${data.trials.current.started} شركة${data.trials.medianDaysToPaid !== null ? ` · الوسيط ${data.trials.medianDaysToPaid} يوم` : ''}`}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {PRODUCTS.map((p) => (
              <div key={p} className="flex items-center justify-between rounded-lg border border-[#ECECEC] bg-white p-4">
                <span className="flex items-center gap-2 text-[14px] font-bold text-[#111111]">
                  <span className="size-3 rounded-sm" style={{ background: PRODUCT[p].color }} />
                  {PRODUCT[p].label}
                </span>
                <span className="text-[14px] text-[#111111]">
                  {kd(data.byProduct[p].amount)} <span className="text-[#A0A0A0]">({num(data.byProduct[p].count)})</span>
                </span>
              </div>
            ))}
          </div>

          <Card title="الإيرادات شهرياً حسب المنتج (12 شهراً)">
            <div className="flex h-56 items-end gap-2" dir="ltr">
              {data.months.map((m) => (
                <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${m.month}: ${kd(m.total)}`}>
                  <div className="flex w-full flex-col-reverse overflow-hidden rounded-t" style={{ height: `${(m.total / monthMax) * 100}%` }}>
                    {PRODUCTS.map((p) =>
                      m[p] > 0 ? <div key={p} style={{ height: `${(m[p] / m.total) * 100}%`, background: PRODUCT[p].color }} /> : null,
                    )}
                  </div>
                  <span className="text-[11px] text-[#6B6A6A]">{m.month.slice(2)}</span>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="حسب الباقة (في المدة)">
              {data.byPlan.length === 0 && <p className="text-[13px] text-[#A0A0A0]">لا فواتير مدفوعة في المدة.</p>}
              <div className="space-y-3">
                {data.byPlan.map((p) => (
                  <div key={`${p.product}-${p.planName}`} className="space-y-1">
                    <div className="flex justify-between text-[13px]">
                      <span className="font-bold text-[#111111]">{p.planName}</span>
                      <span className="text-[#6B6A6A]">{kd(p.amount)} · {num(p.count)}</span>
                    </div>
                    <div className="flex h-2 rounded bg-[#F1F1F1]">
                      <div className="rounded" style={{ width: `${(p.amount / planMax) * 100}%`, background: PRODUCT[p.product].color }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="أكواد الخصم (في المدة)" info={INFO.discount}>
              {data.discounts.length === 0 ? (
                <p className="text-[13px] text-[#A0A0A0]">لم يُستخدم أي كود في المدة.</p>
              ) : (
                <table className="w-full text-[13px]">
                  <thead className="text-[#6B6A6A]">
                    <tr>
                      <th className="py-2 text-right">الكود</th>
                      <th className="py-2 text-right">الاستخدام</th>
                      <th className="py-2 text-right">الخصم</th>
                      <th className="py-2 text-right">المدفوع</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.discounts.map((d) => (
                      <tr key={d.code} className="border-t border-[#ECECEC]">
                        <td className="py-2 font-bold" dir="ltr">{d.code}</td>
                        <td className="py-2">{num(d.uses)}</td>
                        <td className="py-2">{kd(d.discountGiven)}</td>
                        <td className="py-2">{kd(d.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="الاشتراكات الآن">
              <ul className="space-y-2 text-[14px] text-[#111111]">
                <li>اشتراكات شركات مدفوعة سارية: <b>{num(data.subscriptions.companyPaidActive)}</b></li>
                <li>تنتهي خلال 30 يوماً: <b>{num(data.subscriptions.companyPaidExpiring30d)}</b></li>
                <li>شركات في الفترة التجريبية: <b>{num(data.subscriptions.companyTrialsActive)}</b></li>
                <li>باقات إعلانات فيها إعلانات متبقية: <b>{num(data.subscriptions.adSlotsActive)}</b></li>
              </ul>
            </Card>
            <Card title="كل الفواتير منذ البداية" info={INFO.allTime}>
              <ul className="space-y-2 text-[14px] text-[#111111]">
                <li>الإيرادات المدفوعة: <b>{kd(data.allTime.revenuePaid)}</b></li>
                <li>الفواتير: {num(data.allTime.total)} · مدفوعة {num(data.allTime.paid)} · ملغاة {num(data.allTime.cancelled)}</li>
                <li>قيد الانتظار: {num(data.allTime.unpaid.pending.count)} ({kd(data.allTime.unpaid.pending.amount)})</li>
                <li>متأخرة: {num(data.allTime.unpaid.overdue.count)} ({kd(data.allTime.unpaid.overdue.amount)})</li>
              </ul>
              <Link href="/billing" className="mt-3 inline-block text-[13px] font-bold text-primary">
                فتح الاشتراكات والفواتير
              </Link>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
