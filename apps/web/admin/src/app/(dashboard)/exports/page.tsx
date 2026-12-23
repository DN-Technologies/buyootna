'use client'

import { useCallback, useEffect, useState } from 'react'

import PageHeader from '@/components/PageHeader'
import InfoTip from '@/components/activity/InfoTip'
import { useAdminAccess } from '@/components/access/AdminAccessContext'
import {
  ExportDataset,
  ExportJob,
  ExportJobsPage,
  ExportStatus,
  fetchExportLink,
  fetchExports,
  requestExport,
} from '@/lib/admin-exports'

// While something is being built, the list refreshes this often
const REFRESH_MS = 5_000

const STATUS: Record<ExportStatus, { label: string; cls: string }> = {
  PENDING: { label: 'في الانتظار', cls: 'bg-[#F1F1F1] text-[#6B6A6A]' },
  RUNNING: { label: 'قيد الإعداد', cls: 'bg-[#EAF2FF] text-[#3B82F6]' },
  READY: { label: 'جاهز', cls: 'bg-[#E7F8F1] text-[#0E9F6E]' },
  FAILED: { label: 'فشل', cls: 'bg-[#FDECEC] text-[#E5484D]' },
  EXPIRED: { label: 'حُذف الملف', cls: 'bg-[#F1F1F1] text-[#A0A0A0]' },
}

const INFO = {
  new: 'يُعَدّ الملف في الخادم (حتى 50,000 صف) ويظهر هنا عندما يجهز. الخلايا التي تبدأ بـ = + - @ تُحفظ كنص فلا تعمل كمعادلات. الطلب والتحميل يُسجَّلان في «سجل العمليات».',
  history: 'يبقى الملف 24 ساعة بعد أن يجهز ثم يُحذف، ويبقى السطر هنا سنة. يحمّل الملف من طلبه فقط، برابط يعمل 15 دقيقة.',
}

const FILTER_LABEL: Record<string, string> = {
  search: 'بحث',
  role: 'النوع',
  status: 'الحالة',
  action: 'الإجراء',
  from: 'من',
  to: 'إلى',
}

const time = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Kuwait', hour12: false }) : '—'
const size = (b: number | null) =>
  b === null ? '—' : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`

const describeFilters = (f: Record<string, unknown>) => {
  const parts = Object.entries(f)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${FILTER_LABEL[k] ?? k}: ${(k === 'from' || k === 'to') && typeof v === 'string' ? time(v) : String(v)}`)
  return parts.length ? parts.join(' · ') : 'بلا تصفية'
}

function Card({ title, info, actions, children }: { title: string; info?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[#ECECEC] bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[16px] font-bold text-[#111111]">
          {title}
          {info && <InfoTip text={info} />}
        </p>
        {actions}
      </div>
      {children}
    </div>
  )
}

const input = 'h-9 rounded-lg border border-[#ECECEC] px-3 text-[13px]'

function NewExport({ datasets, onDone }: { datasets: ExportDataset[]; onDone: () => void }) {
  const [dataset, setDataset] = useState<ExportDataset>(datasets[0])
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [action, setAction] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const submit = () => {
    // Kuwait days → the UTC moments the audit log is filtered by
    const kw = (day: string, end = false) => (day ? new Date(`${day}T${end ? '24:00' : '00:00'}:00+03:00`).toISOString() : undefined)
    const filters =
      dataset === 'users'
        ? { search: search || undefined, role: role || undefined, status: status || undefined }
        : { action: action || undefined, from: kw(from), to: kw(to, true) }
    setBusy(true)
    setMessage(null)
    requestExport(dataset, filters)
      .then(() => {
        setMessage({ ok: true, text: 'طُلب الملف. سيظهر في القائمة عندما يجهز.' })
        onDone()
      })
      .catch((e: { response?: { data?: { message?: string | string[] } } }) => {
        const m = e.response?.data?.message
        setMessage({ ok: false, text: Array.isArray(m) ? m.join('، ') : (m ?? 'تعذر طلب الملف') })
      })
      .finally(() => setBusy(false))
  }

  return (
    <Card title="ملف جديد" info={INFO.new}>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-[12px] text-[#6B6A6A]">
          البيانات
          <select className={input} value={dataset} onChange={(e) => setDataset(e.target.value as ExportDataset)}>
            {datasets.includes('users') && <option value="users">الحسابات</option>}
            {datasets.includes('audit') && <option value="audit">سجل العمليات</option>}
          </select>
        </label>
        {dataset === 'users' ? (
          <>
            <label className="flex flex-col gap-1 text-[12px] text-[#6B6A6A]">
              بحث (الاسم، البريد، الهاتف)
              <input className={input} value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-[12px] text-[#6B6A6A]">
              النوع
              <select className={input} value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="">الكل</option>
                <option value="INDIVIDUAL">أفراد</option>
                <option value="COMPANY">شركات</option>
                <option value="OFFICE">مكاتب</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[12px] text-[#6B6A6A]">
              الحالة
              <select className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">الكل</option>
                <option value="active">نشط</option>
                <option value="blocked">محظور</option>
                <option value="suspended">موقوف</option>
              </select>
            </label>
          </>
        ) : (
          <>
            <label className="flex flex-col gap-1 text-[12px] text-[#6B6A6A]">
              الإجراء (اختياري)
              <input className={input} dir="ltr" placeholder="USERS_EXPORTED" value={action} onChange={(e) => setAction(e.target.value.trim())} />
            </label>
            <label className="flex flex-col gap-1 text-[12px] text-[#6B6A6A]">
              من يوم
              <input type="date" className={input} value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-[12px] text-[#6B6A6A]">
              إلى يوم
              <input type="date" className={input} value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </>
        )}
        <button type="button" disabled={busy} onClick={submit} className="h-9 rounded-lg bg-primary px-5 text-[13px] font-bold text-white disabled:opacity-60">
          {busy ? 'جارٍ الطلب…' : 'اطلب الملف'}
        </button>
      </div>
      {message && <p className={`mt-3 text-[13px] ${message.ok ? 'text-[#0E9F6E]' : 'text-[#E5484D]'}`}>{message.text}</p>}
    </Card>
  )
}

function JobRow({ job, showWho }: { job: ExportJob; showWho: boolean }) {
  const [error, setError] = useState<string | null>(null)
  const download = () => {
    setError(null)
    fetchExportLink(job.id)
      .then(({ url }) => window.open(url, '_blank', 'noopener'))
      .catch((e: { response?: { data?: { message?: string } } }) => setError(e.response?.data?.message ?? 'تعذر فتح الرابط'))
  }
  return (
    <tr className="border-t border-[#ECECEC] align-top">
      <td className="py-2">
        <p className="font-bold text-[#111111]">{job.title}</p>
        <p className="text-[12px] text-[#6B6A6A]">{describeFilters(job.filters)}</p>
      </td>
      {showWho && <td className="py-2">{job.requestedBy.name ?? '—'}</td>}
      <td className="py-2 whitespace-nowrap" dir="ltr">{time(job.createdAt)}</td>
      <td className="py-2">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS[job.status].cls}`}>{STATUS[job.status].label}</span>
        {job.error && <p className="mt-1 max-w-80 text-[12px] text-[#E5484D]">{job.error}</p>}
      </td>
      <td className="py-2">{job.rowCount === null ? '—' : job.rowCount.toLocaleString('en-US')}</td>
      <td className="py-2">{size(job.bytes)}</td>
      <td className="py-2 text-[12px] text-[#6B6A6A]">
        {job.downloadCount > 0 ? `${job.downloadCount} · آخرها ${time(job.lastDownloadedAt)}` : 'لم يُحمَّل'}
      </td>
      <td className="py-2 whitespace-nowrap">
        {job.canDownload ? (
          <>
            <button type="button" onClick={download} className="font-bold text-primary">تحميل</button>
            <p className="text-[11px] text-[#A0A0A0]">حتى {time(job.expiresAt)}</p>
          </>
        ) : (
          '—'
        )}
        {error && <p className="text-[12px] text-[#E5484D]">{error}</p>}
      </td>
    </tr>
  )
}

/** «ملفات التصدير» (super-admin plan P2-7, behind admin-v2-exports). */
export default function ExportsPage() {
  const { flag, can } = useAdminAccess()
  const enabled = flag('admin-v2-exports')
  const datasets = (['users', 'audit'] as ExportDataset[]).filter((d) => can(d === 'users' ? 'users.export' : 'audit.view'))
  const canSeeAll = can('audit.view')
  const [all, setAll] = useState(false)
  const [page, setPage] = useState(1)
  const [jobs, setJobs] = useState<ExportJobsPage | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    fetchExports(page, all)
      .then((r) => {
        setJobs(r)
        setError(null)
      })
      .catch(() => setError('تعذر تحميل ملفات التصدير.'))
  }, [page, all])

  const busy = jobs?.data.some((j) => j.status === 'PENDING' || j.status === 'RUNNING') ?? false
  useEffect(() => {
    if (!enabled) return
    load()
    if (!busy) return
    const id = setInterval(load, REFRESH_MS)
    return () => clearInterval(id)
  }, [enabled, load, busy])

  if (!enabled)
    return <p className="p-6 text-right text-[14px] text-[#6B6A6A]" dir="rtl">هذه الصفحة غير مفعّلة لحسابك.</p>

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'ملفات التصدير']}
        title="ملفات التصدير"
        subtitle="ملفات CSV كبيرة تُعَدّ في الخلفية، ويبقى كل منها 24 ساعة."
        showExport={false}
      />

      {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}

      {datasets.length > 0 && <NewExport datasets={datasets} onDone={load} />}

      {jobs && (
        <Card
          title="السجل"
          info={INFO.history}
          actions={
            canSeeAll && (
              <div className="flex rounded-xl border border-[#ECECEC] bg-white p-1">
                {[
                  { v: false, label: 'ملفاتي' },
                  { v: true, label: 'كل المشرفين' },
                ].map((o) => (
                  <button
                    key={o.label}
                    type="button"
                    onClick={() => {
                      setAll(o.v)
                      setPage(1)
                    }}
                    className={`h-8 rounded-lg px-4 text-[13px] font-bold ${all === o.v ? 'bg-primary text-white' : 'text-[#111111]'}`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            )
          }
        >
          {jobs.data.length === 0 ? (
            <p className="text-[13px] text-[#A0A0A0]">لا ملفات بعد.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-200 text-[13px] [&_td]:px-2 [&_th]:px-2">
                <thead className="text-[#6B6A6A]">
                  <tr>
                    <th className="py-2 text-right">الملف</th>
                    {all && <th className="py-2 text-right">طلبه</th>}
                    <th className="py-2 text-right">الوقت</th>
                    <th className="py-2 text-right">الحالة</th>
                    <th className="py-2 text-right">الصفوف</th>
                    <th className="py-2 text-right">الحجم</th>
                    <th className="py-2 text-right">التحميل</th>
                    <th className="py-2 text-right" />
                  </tr>
                </thead>
                <tbody>
                  {jobs.data.map((j) => (
                    <JobRow key={j.id} job={j} showWho={all} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {jobs.meta.totalPages > 1 && (
            <div className="mt-3 flex items-center gap-3 text-[13px]">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="font-bold text-primary disabled:text-[#A0A0A0]">
                السابق
              </button>
              <span>
                {page} / {jobs.meta.totalPages}
              </span>
              <button type="button" disabled={page >= jobs.meta.totalPages} onClick={() => setPage(page + 1)} className="font-bold text-primary disabled:text-[#A0A0A0]">
                التالي
              </button>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
