'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'

import PageHeader from '@/components/PageHeader'
import ActivityChart from '@/components/activity/ActivityChart'
import InfoTip from '@/components/activity/InfoTip'
import LifecycleBars from '@/components/growth/LifecycleBars'
import RetentionHeatmap from '@/components/growth/RetentionHeatmap'
import { useAdminAccess } from '@/components/access/AdminAccessContext'
import { kuwaitToday, shiftDay } from '@/lib/admin-activity'
import {
  AdminCohortUsers,
  AdminGrowth,
  AdminRetention,
  CohortCell,
  CohortRow,
  GrowthIdentityType,
  SignUpMethod,
  SuspendReason,
  fetchAdminGrowth,
  fetchAdminRetention,
  fetchCohortUsers,
} from '@/lib/admin-growth'

const RANGES = [
  { days: 7, label: '7 أيام' },
  { days: 30, label: '30 يوماً' },
  { days: 90, label: '90 يوماً' },
]

const TYPE_LABEL: Record<GrowthIdentityType, string> = {
  INDIVIDUAL: 'أفراد',
  COMPANY: 'شركات',
  OFFICE: 'مكاتب',
  PROVIDER: 'مزودو خدمة',
}

const METHOD_LABEL: Record<SignUpMethod, string> = {
  phone: 'رقم الهاتف',
  email: 'البريد الإلكتروني',
  google: 'Google',
  apple: 'Apple',
}

const REASON_LABEL: Record<SuspendReason, string> = {
  temp_break: 'استراحة مؤقتة',
  not_using: 'لا أستخدم التطبيق',
  technical: 'مشكلة تقنية',
  other: 'أخرى',
}

// ⓘ on every number: what it counts and where it comes from
const DEFINITIONS = {
  newAccounts:
    'حسابات أُنشئت في المدة بتوقيت الكويت (من جدول المستخدمين)، مقارنةً بالعدد نفسه من الأيام قبلها. الحساب = مستخدم واحد مهما كان عدد ملفاته.',
  newPersonas:
    'ملفات أُضيفت في المدة حسب نوعها: كل حساب جديد يبدأ بملف فرد، وقد يضيف لاحقاً ملف شركة أو مكتب أو مزود خدمة.',
  methods:
    'كيف سجّل الحساب الجديد: Google أو Apple إذا رُبط حسابه بهما عند إنشائه (خلال 5 دقائق)، وإلا طريقة الدخول بكلمة المرور (رقم الهاتف أو البريد). ربط Google لاحقاً لا يغيّر طريقة التسجيل.',
  suspensions:
    'من عطّل حسابه بنفسه (تعطيل مؤقت) في المدة، والأسباب التي اختارها (يمكن اختيار أكثر من سبب). «عادوا»: من أعاد تفعيل حسابه بعدها. نص «أخرى» لا يظهر هنا.',
  chart: 'حسابات جديدة يومياً، وملفات جديدة حسب نوعها. اليوم الحالي حتى الآن.',
  retention:
    'لكل أسبوع تسجيل (يبدأ السبت): كم من حساباته استخدم التطبيق في الأسبوع W+n أو أي أسبوع بعده («عاد في أو بعد»). W0 = أسبوع التسجيل نفسه. من سجل النشاط اليومي؛ الحسابات الداخلية مستبعدة.',
  lifecycle:
    'جدد: أُنشئ الحساب في هذا الأسبوع. عائدون: نشط هذا الأسبوع والذي قبله. رجعوا بعد غياب: نشط هذا الأسبوع لا الذي قبله وأُنشئ قبله. غابوا: نشط الأسبوع السابق لا هذا الأسبوع (تحت الصفر).',
} as const

const fmt = (v: number) => v.toLocaleString('en-US')

function Panel({ title, info, children }: { title: string; info: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-60 flex-1 flex-col gap-3 rounded-lg border border-[#ECECEC] bg-white p-4" dir="rtl">
      <p className="flex items-center gap-1.5 text-[14px] font-medium text-[#6B6A6A]">
        {title}
        <InfoTip text={info} />
      </p>
      {children}
    </div>
  )
}

function ShareRows({ rows }: { rows: { label: string; value: number }[] }) {
  const total = rows.reduce((s, r) => s + r.value, 0)
  return (
    <div className="flex flex-col gap-2">
      {rows.map((r) => {
        const share = total > 0 ? r.value / total : 0
        return (
          <div key={r.label} className="flex items-center gap-2 text-[13px]">
            <span className="w-32 shrink-0 text-[#111111]">{r.label}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#F1F1F1]">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${share * 100}%` }} />
            </span>
            <span className="w-16 shrink-0 text-left font-bold text-[#111111]" dir="ltr">
              {fmt(r.value)}
              {total > 0 && <span className="font-normal text-[#A0A0A0]"> {Math.round(share * 100)}%</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function ChangeBadge({ current, changePct }: { current: number; changePct: number | null }) {
  if (changePct === null)
    return current > 0 ? (
      <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 text-[12px] font-bold text-[#3B82F6]">جديد</span>
    ) : null
  const up = changePct >= 0
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[12px] font-bold ${up ? 'bg-[#E7F8F1] text-[#0E9F6E]' : 'bg-[#FDECEC] text-[#E5484D]'}`}
      dir="ltr"
    >
      {up ? '+' : ''}
      {changePct}%
    </span>
  )
}

interface OpenCell {
  cohort: CohortRow
  cell: CohortCell
  active: boolean
  page: number
}

function CohortUsersSheet({ open, onClose, onChange }: { open: OpenCell; onClose: () => void; onChange: (o: OpenCell) => void }) {
  const [data, setData] = useState<AdminCohortUsers | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setData(null)
    setError(null)
    fetchCohortUsers({ week: open.cohort.weekStart, n: open.cell.n, active: open.active, page: open.page })
      .then(setData)
      .catch(() => setError('تعذر تحميل الحسابات.'))
  }, [open])
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  return (
    <div className="fixed inset-0 z-40 flex justify-start bg-black/30" onClick={onClose}>
      <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 text-right" dir="rtl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[18px] font-bold text-[#111111]">
              تسجيل أسبوع <span dir="ltr">{open.cohort.weekStart}</span> · W{open.cell.n}
            </p>
            <p className="text-[13px] text-[#6B6A6A]">
              الحسابات: {open.cohort.size} · استخدم التطبيق منها في W{open.cell.n} أو بعده: {open.cell.active ?? 0}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="rounded-lg p-1 hover:bg-[#F1F1F1]">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mb-4 flex rounded-xl border border-[#ECECEC] bg-white p-1">
          {[
            { active: true, label: 'عادوا' },
            { active: false, label: 'لم يعودوا' },
          ].map((o) => (
            <button
              key={String(o.active)}
              type="button"
              onClick={() => onChange({ ...open, active: o.active, page: 1 })}
              className={`h-8 flex-1 rounded-lg text-[13px] font-bold ${open.active === o.active ? 'bg-primary text-white' : 'text-[#111111]'}`}
            >
              {o.label}
            </button>
          ))}
        </div>
        {error && <p className="text-[14px] text-red-600">{error}</p>}
        {!data && !error && <p className="text-[14px] text-[#6B6A6A]">جارٍ التحميل…</p>}
        {data && data.users.length === 0 && <p className="text-[14px] text-[#6B6A6A]">لا توجد حسابات.</p>}
        {data && data.users.length > 0 && (
          <table className="w-full text-[13px]">
            <thead className="border-b border-[#ECECEC] text-[#6B6A6A]">
              <tr>
                <th className="py-2 text-right font-bold">الحساب</th>
                <th className="py-2 text-right font-bold">التسجيل</th>
                <th className="py-2 text-right font-bold">آخر نشاط</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id} className="border-b border-[#ECECEC] last:border-0">
                  <td className="py-2">
                    <Link href={`/users/${u.id}`} className="font-bold text-primary hover:underline">
                      {u.name || 'بدون اسم'}
                    </Link>
                    <div className="text-[12px] text-[#A0A0A0]" dir="ltr">
                      {u.phone || u.email || '—'}
                    </div>
                  </td>
                  <td className="py-2" dir="ltr">{u.createdDay}</td>
                  <td className="py-2" dir="ltr">{u.lastActiveDay ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && pages > 1 && (
          <div className="mt-4 flex items-center justify-between text-[13px]">
            <button
              type="button"
              disabled={open.page <= 1}
              onClick={() => onChange({ ...open, page: open.page - 1 })}
              className="rounded-lg border border-[#ECECEC] px-3 py-1 disabled:opacity-40"
            >
              السابق
            </button>
            <span>
              {open.page} / {pages}
            </span>
            <button
              type="button"
              disabled={open.page >= pages}
              onClick={() => onChange({ ...open, page: open.page + 1 })}
              className="rounded-lg border border-[#ECECEC] px-3 py-1 disabled:opacity-40"
            >
              التالي
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * «النمو والاحتفاظ» (super-admin plan P1-2, behind `admin-v2-analytics`):
 * new accounts and personas, how people sign up, self-suspensions, weekly
 * retention cohorts and lifecycle. Read only; per account; weeks start
 * Saturday; internal accounts left out.
 */
export default function GrowthPage() {
  const { flag, can } = useAdminAccess()
  const enabled = flag('admin-v2-analytics')
  const [rangeDays, setRangeDays] = useState(30)
  const [growth, setGrowth] = useState<AdminGrowth | null>(null)
  const [retention, setRetention] = useState<AdminRetention | null>(null)
  const [growthError, setGrowthError] = useState<string | null>(null)
  const [retentionError, setRetentionError] = useState<string | null>(null)
  const [openCell, setOpenCell] = useState<OpenCell | null>(null)

  useEffect(() => {
    if (!enabled) return
    const to = kuwaitToday()
    setGrowthError(null)
    fetchAdminGrowth({ from: shiftDay(to, -(rangeDays - 1)), to })
      .then(setGrowth)
      .catch(() => setGrowthError('تعذر تحميل أرقام النمو.'))
  }, [rangeDays, enabled])

  useEffect(() => {
    if (!enabled) return
    fetchAdminRetention()
      .then(setRetention)
      .catch(() => setRetentionError('تعذر تحميل الاحتفاظ.'))
  }, [enabled])

  const days = useMemo(() => growth?.days ?? [], [growth])

  if (!enabled)
    return (
      <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
        <PageHeader breadcrumbs={['الرئيسية', 'النمو والاحتفاظ']} title="النمو والاحتفاظ" showExport={false} />
        <p className="text-[14px] text-[#6B6A6A]">هذه الصفحة غير مفعّلة بعد.</p>
      </div>
    )

  const t = growth?.totals
  const cohortsWeeks = retention?.cohorts.length ?? 0

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'النمو والاحتفاظ']}
        title="النمو والاحتفاظ"
        subtitle="من ينضم إلى بيوتنا، وكيف، ومن يبقى. بتوقيت الكويت؛ الأسابيع تبدأ السبت؛ حسابات المشرفين والمراجعة والاختبار مستبعدة."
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
        <span className="text-[13px] text-[#6B6A6A]">
          النشطون يومياً وأسبوعياً وشهرياً والالتصاق في{' '}
          <Link href="/activity" className="font-bold text-primary hover:underline">
            النشاط اليومي
          </Link>
        </span>
      </div>

      {growthError && <p className="text-[14px] font-medium text-red-600">{growthError}</p>}
      {!growth && !growthError && <p className="text-[14px] text-[#6B6A6A]">جارٍ التحميل…</p>}

      {growth && t && (
        <>
          <div className="flex flex-wrap gap-4">
            <Panel title="حسابات جديدة" info={DEFINITIONS.newAccounts}>
              <div className="flex items-center gap-3">
                <span className="text-[28px] font-bold text-[#111111]">{fmt(t.newAccounts)}</span>
                <ChangeBadge current={t.newAccounts} changePct={t.changePct} />
              </div>
              <span className="text-[12px] text-[#A0A0A0]">
                قبلها: {fmt(t.previousNewAccounts)} (<span dir="ltr">{growth.previousFrom}</span> –{' '}
                <span dir="ltr">{growth.previousTo}</span>)
              </span>
            </Panel>
            <Panel title="ملفات جديدة حسب النوع" info={DEFINITIONS.newPersonas}>
              <ShareRows
                rows={(Object.keys(TYPE_LABEL) as GrowthIdentityType[]).map((k) => ({
                  label: TYPE_LABEL[k],
                  value: t.newPersonas[k],
                }))}
              />
            </Panel>
            <Panel title="طريقة التسجيل" info={DEFINITIONS.methods}>
              <ShareRows
                rows={(Object.keys(METHOD_LABEL) as SignUpMethod[]).map((k) => ({
                  label: METHOD_LABEL[k],
                  value: t.signUpMethods[k],
                }))}
              />
            </Panel>
            <Panel title="تعطيل الحساب ذاتياً" info={DEFINITIONS.suspensions}>
              <div className="flex flex-wrap gap-4 text-[13px] text-[#6B6A6A]">
                <span>
                  مرات التعطيل <b className="text-[20px] text-[#111111]">{fmt(t.suspensions.started)}</b>
                </span>
                <span>
                  الحسابات <b className="text-[#111111]">{fmt(t.suspensions.accounts)}</b>
                </span>
                <span>
                  عادوا <b className="text-[#111111]">{fmt(t.suspensions.reactivated)}</b>
                </span>
                <span>
                  لمدة محددة <b className="text-[#111111]">{fmt(t.suspensions.timed)}</b>
                </span>
              </div>
              <ShareRows
                rows={(Object.keys(REASON_LABEL) as SuspendReason[]).map((k) => ({
                  label: REASON_LABEL[k],
                  value: t.suspensions.reasons[k],
                }))}
              />
            </Panel>
          </div>

          <ActivityChart
            title="الحسابات والملفات الجديدة"
            subtitle={DEFINITIONS.chart}
            days={days.map((d) => d.day)}
            series={[
              { key: 'accounts', label: 'حسابات', color: '#15304D', values: days.map((d) => d.newAccounts) },
              { key: 'individual', label: TYPE_LABEL.INDIVIDUAL, color: '#3B82F6', values: days.map((d) => d.newPersonas.INDIVIDUAL) },
              { key: 'company', label: TYPE_LABEL.COMPANY, color: '#12C281', values: days.map((d) => d.newPersonas.COMPANY) },
              { key: 'office', label: TYPE_LABEL.OFFICE, color: '#F5B846', values: days.map((d) => d.newPersonas.OFFICE) },
              { key: 'provider', label: TYPE_LABEL.PROVIDER, color: '#8B5CF6', values: days.map((d) => d.newPersonas.PROVIDER) },
            ]}
          />
        </>
      )}

      <section className="space-y-3">
        <h2 className="flex items-center gap-1.5 text-[18px] font-bold text-[#111111]">
          الاحتفاظ الأسبوعي
          <InfoTip text={DEFINITIONS.retention} />
        </h2>
        {retentionError && <p className="text-[14px] font-medium text-red-600">{retentionError}</p>}
        {!retention && !retentionError && <p className="text-[14px] text-[#6B6A6A]">جارٍ التحميل…</p>}
        {retention && (
          <>
            <div className="rounded-xl border border-[#F5B846] bg-[rgba(245,184,70,0.1)] px-4 py-3 text-[13px] font-medium text-[#8A5A00]">
              {!retention.historyStartsOn
                ? 'لم يُسجَّل أي نشاط بعد: الاحتفاظ يظهر بعد أول أسبوع من سجل النشاط اليومي.'
                : cohortsWeeks < 9
                  ? `سجل النشاط يبدأ يوم ${retention.historyStartsOn}، فتظهر ${cohortsWeeks} أسابيع فقط من 9. تكتمل الصورة بعد 8 أسابيع من السجل. الخانات المحاطة بخط متقطع: أسبوع لم ينتهِ بعد، أو يبدأ قبل السجل (الرقم حدّ أدنى، وعليه ≥).`
                  : 'الخانات المحاطة بخط متقطع: أسبوع لم ينتهِ بعد (الرقم قد يزيد).'}
              {can('users.view') && retention.cohorts.length > 0 ? ' اضغط على خانة لرؤية حساباتها.' : ''}
            </div>
            {retention.cohorts.length > 0 && (
              <RetentionHeatmap
                cohorts={retention.cohorts}
                average={retention.average}
                onOpenCell={
                  can('users.view')
                    ? (cohort, cell) => setOpenCell({ cohort, cell, active: true, page: 1 })
                    : undefined
                }
              />
            )}
          </>
        )}
      </section>

      {retention && retention.lifecycle.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-1.5 text-[18px] font-bold text-[#111111]">
            دورة الحسابات
            <InfoTip text={DEFINITIONS.lifecycle} />
          </h2>
          <LifecycleBars weeks={retention.lifecycle} />
        </section>
      )}

      {(growth || retention) && (
        <p className="text-[12px] text-[#A0A0A0]">
          حسابات داخلية مستبعدة من كل الأرقام: {growth?.excludedAccounts ?? retention?.excludedAccounts} (المشرفون، حسابات مراجعة App
          Store، أرقام الاختبار). العد لكل حساب لا لكل ملف.
        </p>
      )}

      {openCell && <CohortUsersSheet open={openCell} onClose={() => setOpenCell(null)} onChange={setOpenCell} />}
    </div>
  )
}
