'use client'

import { useCallback, useEffect, useState } from 'react'

import PageHeader from '@/components/PageHeader'
import InfoTip from '@/components/activity/InfoTip'
import { useAdminAccess } from '@/components/access/AdminAccessContext'
import {
  HealthStatus,
  JobRunRow,
  JobState,
  JobSummary,
  SystemHealth,
  SystemTraffic,
  fetchJobRuns,
  fetchSystemHealth,
  fetchSystemJobs,
  fetchSystemTraffic,
} from '@/lib/admin-system'

// A failed job shows within this time (the API writes the run as it ends)
const REFRESH_MS = 30_000

const STATUS: Record<HealthStatus, { label: string; cls: string }> = {
  ok: { label: 'يعمل', cls: 'bg-[#E7F8F1] text-[#0E9F6E]' },
  warn: { label: 'تنبيه', cls: 'bg-[rgba(245,184,70,0.15)] text-[#8A5A00]' },
  down: { label: 'متوقف', cls: 'bg-[#FDECEC] text-[#E5484D]' },
}

const JOB_STATE: Record<JobState, { label: string; cls: string }> = {
  failed: { label: 'فشل آخر تشغيل', cls: 'bg-[#E5484D] text-white' },
  stuck: { label: 'عالق', cls: 'bg-[#FDECEC] text-[#E5484D]' },
  running: { label: 'يعمل الآن', cls: 'bg-[#EAF2FF] text-[#3B82F6]' },
  never: { label: 'لم يعمل بعد', cls: 'bg-[#F1F1F1] text-[#6B6A6A]' },
  ok: { label: 'نجح', cls: 'bg-[#E7F8F1] text-[#0E9F6E]' },
}

const INFO = {
  jobs: 'كل المهام المجدولة في الخادم. يُسجَّل كل تشغيل عند انتهائه، فيظهر الفشل هنا خلال 30 ثانية (تحديث الصفحة). «عالق»: بدأ قبل أكثر من 6 ساعات ولم ينتهِ (أُعيد تشغيل الخادم أثناءه).',
  traffic: 'الطلبات المحفوظة دقيقة بدقيقة (تُحفظ كل دقيقة، وتُحذف بعد 30 يوماً). p95: أبطأ دقيقة في كل عمود. «آخر ساعة»: من ذاكرة الخادم مباشرة، بنسب مئوية دقيقة.',
  checks: 'نفس فحوص بوابة الاختبار: قاعدة البيانات، الترحيلات، التخزين، البريد، الرسائل، الخادم، وتطبيقات الويب.',
}

const time = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Kuwait', hour12: false }) : '—'
const ms = (v: number | null) => (v === null ? '—' : v < 1000 ? `${v} ms` : `${(v / 1000).toFixed(1)} s`)
const num = (v: number) => v.toLocaleString('en-US')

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

function RunsDrawer({ job, onClose }: { job: string; onClose: () => void }) {
  const [runs, setRuns] = useState<JobRunRow[] | null>(null)
  useEffect(() => {
    fetchJobRuns(job).then((r) => setRuns(r.runs)).catch(() => setRuns([]))
  }, [job])
  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/30" onClick={onClose}>
      <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 text-right" dir="rtl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <p className="text-[16px] font-bold" dir="ltr">{job}</p>
          <button type="button" onClick={onClose} className="text-[13px] font-bold text-primary">إغلاق</button>
        </div>
        {!runs && <p className="text-[13px] text-[#6B6A6A]">جارٍ التحميل…</p>}
        <ul className="space-y-2">
          {runs?.map((r) => (
            <li key={r.id} className="rounded-lg border border-[#ECECEC] p-3 text-[13px]">
              <div className="flex justify-between">
                <span className={r.status === 'FAILED' ? 'font-bold text-[#E5484D]' : r.status === 'OK' ? 'text-[#0E9F6E]' : 'text-[#3B82F6]'}>
                  {r.status === 'FAILED' ? 'فشل' : r.status === 'OK' ? 'نجح' : 'يعمل'}
                </span>
                <span className="text-[#6B6A6A]" dir="ltr">{time(r.startedAt)} · {ms(r.durationMs)}</span>
              </div>
              {r.error && <pre className="mt-2 whitespace-pre-wrap text-[12px] text-[#E5484D]" dir="ltr">{r.error}</pre>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** «صحة النظام» (super-admin plan P1-6, behind admin-v2-system). Read only. */
export default function SystemPage() {
  const { flag } = useAdminAccess()
  const enabled = flag('admin-v2-system')
  const [health, setHealth] = useState<SystemHealth | null>(null)
  const [jobs, setJobs] = useState<JobSummary[] | null>(null)
  const [traffic, setTraffic] = useState<SystemTraffic | null>(null)
  const [hours, setHours] = useState(24)
  const [openJob, setOpenJob] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)

  const load = useCallback(() => {
    Promise.all([fetchSystemHealth(), fetchSystemJobs(), fetchSystemTraffic(hours)])
      .then(([h, j, t]) => {
        setHealth(h)
        setJobs(j.jobs)
        setTraffic(t)
        setError(null)
        setUpdatedAt(new Date())
      })
      .catch(() => setError('تعذر تحميل صحة النظام.'))
  }, [hours])

  useEffect(() => {
    if (!enabled) return
    load()
    const id = setInterval(load, REFRESH_MS)
    return () => clearInterval(id)
  }, [enabled, load])

  if (!enabled)
    return <p className="p-6 text-right text-[14px] text-[#6B6A6A]" dir="rtl">هذه الصفحة غير مفعّلة لحسابك.</p>

  const failing = jobs?.filter((j) => j.state === 'failed' || j.state === 'stuck') ?? []
  const peak = Math.max(1, ...(traffic?.series.map((s) => s.requests) ?? [0]))

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'صحة النظام']}
        title="صحة النظام"
        subtitle={`الخادم وقاعدة البيانات والمهام المجدولة والطلبات. يتحدث كل 30 ثانية${updatedAt ? ` · آخر تحديث ${updatedAt.toLocaleTimeString('en-GB', { hour12: false })}` : ''}.`}
        showExport={false}
      />

      {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}

      {failing.length > 0 && (
        <div className="rounded-xl border border-[#E5484D] bg-[#FDECEC] px-4 py-3 text-[14px] font-bold text-[#E5484D]">
          مهام تحتاج انتباهاً: {failing.map((j) => j.job).join('، ')}
        </div>
      )}

      {health && (
        <Card title={`الحالة: ${STATUS[health.status].label}`} info={INFO.checks}>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {health.checks.map((c) => (
              <div key={c.key} className="flex flex-col gap-1 rounded-lg border border-[#ECECEC] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-bold text-[#111111]">{c.label}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS[c.status].cls}`}>{STATUS[c.status].label}</span>
                </div>
                <span className="text-[12px] text-[#6B6A6A]">{c.detail}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-[#A0A0A0]" dir="ltr">
            {health.version.environment} · {health.version.commit?.slice(0, 7) ?? 'no commit'} · started {time(health.version.startedAt)}
          </p>
        </Card>
      )}

      {jobs && (
        <Card title="المهام المجدولة" info={INFO.jobs}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-200 text-[13px]">
              <thead className="text-[#6B6A6A]">
                <tr>
                  <th className="py-2 text-right">المهمة</th>
                  <th className="py-2 text-right">الحالة</th>
                  <th className="py-2 text-right">آخر تشغيل</th>
                  <th className="py-2 text-right">المدة</th>
                  <th className="py-2 text-right">24 ساعة</th>
                  <th className="py-2 text-right">آخر فشل</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.job} className="cursor-pointer border-t border-[#ECECEC] hover:bg-[#F8FAFC]" onClick={() => setOpenJob(j.job)}>
                    <td className="py-2" dir="ltr">
                      <span className="font-bold">{j.job}</span>
                      {j.cron && <span className="ml-2 text-[11px] text-[#A0A0A0]">{j.cron}</span>}
                    </td>
                    <td className="py-2">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${JOB_STATE[j.state].cls}`}>{JOB_STATE[j.state].label}</span>
                    </td>
                    <td className="py-2 whitespace-nowrap" dir="ltr">{time(j.lastRun?.startedAt ?? null)}</td>
                    <td className="py-2">{ms(j.lastRun?.durationMs ?? null)}</td>
                    <td className="py-2">
                      {num(j.runs24h)} تشغيل{j.failures24h > 0 && <span className="font-bold text-[#E5484D]"> · {num(j.failures24h)} فشل</span>}
                    </td>
                    <td className="max-w-80 truncate py-2 text-[#E5484D]" dir="ltr" title={j.lastFailure?.error ?? ''}>
                      {j.lastFailure ? `${time(j.lastFailure.startedAt)} ${j.lastFailure.error ?? ''}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {traffic && (
        <>
          <div className="flex rounded-xl border border-[#ECECEC] bg-white p-1 w-fit">
            {[1, 24, 168].map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHours(h)}
                className={`h-8 rounded-lg px-4 text-[13px] font-bold ${hours === h ? 'bg-primary text-white' : 'text-[#111111]'}`}
              >
                {h === 1 ? 'ساعة' : h === 24 ? '24 ساعة' : '7 أيام'}
              </button>
            ))}
          </div>
          <Card title="الطلبات" info={INFO.traffic}>
            <div className="mb-4 flex flex-wrap gap-6 text-[13px] text-[#111111]">
              <span>الطلبات: <b>{num(traffic.totals.requests)}</b></span>
              <span>أخطاء الخادم (5xx): <b className="text-[#E5484D]">{num(traffic.totals.errors5xx)}</b></span>
              <span>أخطاء الطلب (4xx): <b>{num(traffic.totals.errors4xx)}</b></span>
              <span>آخر ساعة: p50 <b>{ms(traffic.lastHour.p50Ms)}</b> · p95 <b>{ms(traffic.lastHour.p95Ms)}</b></span>
            </div>
            {traffic.series.length === 0 ? (
              <p className="text-[13px] text-[#A0A0A0]">لا طلبات محفوظة في هذه المدة بعد.</p>
            ) : (
              <div className="flex h-40 items-end gap-px" dir="ltr">
                {traffic.series.map((s) => (
                  <div
                    key={s.at}
                    className="flex flex-1 flex-col-reverse"
                    style={{ height: `${(s.requests / peak) * 100}%` }}
                    title={`${time(s.at)}: ${s.requests} · 5xx ${s.errors5xx} · p95 ${ms(s.p95Ms)}`}
                  >
                    <div className="bg-[#3B82F6]" style={{ height: `${((s.requests - s.errors5xx) / Math.max(1, s.requests)) * 100}%` }} />
                    {s.errors5xx > 0 && <div className="bg-[#E5484D]" style={{ height: `${(s.errors5xx / s.requests) * 100}%` }} />}
                  </div>
                ))}
              </div>
            )}
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            {[
              { title: 'أبطأ المسارات (p95)', rows: traffic.slowestRoutes },
              { title: 'مسارات فيها أخطاء', rows: traffic.failingRoutes },
            ].map((t) => (
              <Card key={t.title} title={t.title}>
                {t.rows.length === 0 ? (
                  <p className="text-[13px] text-[#A0A0A0]">لا شيء في هذه المدة.</p>
                ) : (
                  <table className="w-full text-[12px]">
                    <thead className="text-[#6B6A6A]">
                      <tr>
                        <th className="py-1 text-right">المسار</th>
                        <th className="py-1 text-right">طلبات</th>
                        <th className="py-1 text-right">5xx</th>
                        <th className="py-1 text-right">4xx</th>
                        <th className="py-1 text-right">p95</th>
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows.map((r) => (
                        <tr key={r.route} className="border-t border-[#ECECEC]">
                          <td className="py-1" dir="ltr">{r.route}</td>
                          <td className="py-1">{num(r.requests)}</td>
                          <td className="py-1 text-[#E5484D]">{num(r.errors5xx)}</td>
                          <td className="py-1">{num(r.errors4xx)}</td>
                          <td className="py-1">{ms(r.p95Ms)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </Card>
            ))}
          </div>
        </>
      )}

      {openJob && <RunsDrawer job={openJob} onClose={() => setOpenJob(null)} />}
    </div>
  )
}
