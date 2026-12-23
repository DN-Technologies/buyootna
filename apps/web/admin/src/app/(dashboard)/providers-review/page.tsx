'use client'

import { useCallback, useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import { Eye, ShieldCheck } from 'lucide-react'

import PageHeader from '@/components/PageHeader'
import { useAdminAccess } from '@/components/access/AdminAccessContext'
import {
  approveProvider,
  BADGE_LABEL,
  fetchIdImageUrl,
  fetchProvider,
  fetchProviderQueue,
  ID_FIELDS,
  IdImageSide,
  PROFILE_FIELDS,
  PROVIDER_STATUS_LABEL,
  ProviderCheck,
  ProviderDetail,
  ProviderQueue,
  QueueStatus,
  rejectProvider,
  requestProviderChanges,
  SIDE_LABEL,
} from '@/lib/admin-providers'

const TABS: QueueStatus[] = ['PENDING', 'CHANGES_REQUESTED', 'APPROVED', 'REJECTED', 'ALL']
const TAB_LABEL: Record<QueueStatus, string> = {
  ...PROVIDER_STATUS_LABEL,
  ALL: 'الكل',
}
const SIDES: IdImageSide[] = ['front', 'back', 'selfie']

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('ar-KW', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'

function apiError(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const message = (error.response?.data as { message?: unknown } | undefined)?.message
    if (typeof message === 'string') return message
  }
  return fallback
}

/**
 * «مراجعة مقدمي الخدمة» (plan individual-providers, step 3): providers who
 * sent their application, oldest first; open one to see the profile and its
 * civil ID check, then approve, ask for changes or refuse. The ID photos are
 * shown only on request (each view is audited, and needs its own permission).
 */
export default function ProvidersReviewPage() {
  const [tab, setTab] = useState<QueueStatus>('PENDING')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [queue, setQueue] = useState<ProviderQueue | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(null)
    fetchProviderQueue({ status: tab, search: search.trim() || undefined, page })
      .then(setQueue)
      .catch((e) => setError(apiError(e, 'تعذر تحميل الطلبات.')))
  }, [tab, search, page])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'مراجعة مقدمي الخدمة']}
        title="مراجعة مقدمي الخدمة"
        subtitle="طلبات «مقدم خدمة فردي»: لا يظهر مقدم الخدمة للعملاء قبل اعتماده. «موثّق» تعني أن بيوتنا تحققت من هويته، لا أنه بلا سوابق."
      />

      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTab(t)
              setPage(1)
            }}
            className={
              tab === t
                ? 'h-9 rounded-xl bg-primary px-4 text-[13px] font-bold text-white'
                : 'h-9 rounded-xl border border-[#ECECEC] bg-white px-4 text-[13px] font-bold text-[#111111]'
            }
          >
            {TAB_LABEL[t]}
            {t !== 'ALL' && queue ? ` (${queue.counts[t]})` : ''}
          </button>
        ))}
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          placeholder="بحث بالاسم أو الهاتف أو الرقم المدني"
          className="h-9 min-w-[260px] flex-1 rounded-xl border border-[#ECECEC] bg-white px-3 text-[13px] outline-none focus:border-primary"
        />
      </div>

      {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}
      {queue === null && !error && <p className="text-[14px] text-[#6B6A6A]">جارٍ التحميل…</p>}
      {queue?.data.length === 0 && <p className="text-[14px] text-[#6B6A6A]">لا توجد طلبات هنا.</p>}

      {queue && queue.data.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#ECECEC] bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-[#F9F9F9] text-[#6B6A6A]">
              <tr>
                <th className="p-3 text-right font-bold">مقدم الخدمة</th>
                <th className="p-3 text-right font-bold">التخصص</th>
                <th className="p-3 text-right font-bold">الهاتف</th>
                <th className="p-3 text-right font-bold">أُرسل في</th>
                <th className="p-3 text-right font-bold">الحالة</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {queue.data.map((row) => (
                <tr key={row.identityId} data-testid={`provider-row-${row.identityId}`} className="border-t border-[#ECECEC]">
                  <td className="p-3 font-bold text-[#111111]">{row.name}</td>
                  <td className="p-3">{row.mainTradeLabel}</td>
                  <td className="p-3" dir="ltr">{row.phone ?? '—'}</td>
                  <td className="p-3">{day(row.submittedAt)}</td>
                  <td className="p-3">
                    {PROVIDER_STATUS_LABEL[row.status]}
                    {row.badge !== 'NONE' && ` · ${BADGE_LABEL[row.badge]}`}
                  </td>
                  <td className="p-3 text-left">
                    <button
                      type="button"
                      onClick={() => setOpenId(row.identityId)}
                      className="h-8 rounded-xl border border-[#ECECEC] px-3 font-bold text-primary"
                    >
                      {row.status === 'PENDING' ? 'مراجعة' : 'عرض'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {queue.meta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 border-t border-[#ECECEC] p-3 text-[13px]">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="font-bold disabled:opacity-40">
                السابق
              </button>
              <span>
                {page} / {queue.meta.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= queue.meta.totalPages}
                onClick={() => setPage(page + 1)}
                className="font-bold disabled:opacity-40"
              >
                التالي
              </button>
            </div>
          )}
        </div>
      )}

      {openId && (
        <ProviderPanel
          identityId={openId}
          onClose={() => setOpenId(null)}
          onDecided={() => {
            load()
          }}
        />
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[12px] font-bold text-[#6B6A6A]">{label}</span>
      <span className="text-[14px] text-[#111111]">{children || '—'}</span>
    </div>
  )
}

function ProviderPanel({
  identityId,
  onClose,
  onDecided,
}: {
  identityId: string
  onClose: () => void
  onDecided: () => void
}) {
  const { can } = useAdminAccess()
  const [detail, setDetail] = useState<ProviderDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'changes' | 'reject' | null>(null)
  const [issues, setIssues] = useState<Record<string, string>>({})
  const [reason, setReason] = useState('')

  useEffect(() => {
    setDetail(null)
    fetchProvider(identityId)
      .then(setDetail)
      .catch((e) => setError(apiError(e, 'تعذر تحميل الطلب.')))
  }, [identityId])

  const decide = async (run: () => Promise<ProviderDetail>) => {
    setBusy(true)
    setError(null)
    try {
      setDetail(await run())
      setMode(null)
      setIssues({})
      setReason('')
      onDecided()
    } catch (e) {
      setError(apiError(e, 'تعذر حفظ القرار.'))
    } finally {
      setBusy(false)
    }
  }

  const canDecide = can('verifications.decide')
  const waiting = detail?.status === 'PENDING'
  const filled = Object.fromEntries(
    Object.entries(issues).filter(([, v]) => v.trim()),
  )

  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/30" onClick={onClose}>
      <div
        role="dialog"
        aria-label="طلب مقدم الخدمة"
        className="flex h-full w-full max-w-[640px] flex-col gap-5 overflow-y-auto bg-white p-6"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-bold text-[#111111]">{detail?.name ?? 'طلب مقدم الخدمة'}</h2>
          <button type="button" onClick={onClose} className="text-[13px] font-bold text-[#6B6A6A]">
            إغلاق
          </button>
        </div>

        {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}
        {!detail && !error && <p className="text-[14px] text-[#6B6A6A]">جارٍ التحميل…</p>}

        {detail && (
          <>
            <div className="flex flex-wrap gap-2 text-[13px] font-bold">
              <span className="rounded-full bg-[#F5F7F9] px-3 py-1">{PROVIDER_STATUS_LABEL[detail.status]}</span>
              <span className="flex items-center gap-1 rounded-full bg-[#F5F7F9] px-3 py-1">
                <ShieldCheck className="size-4" />
                {BADGE_LABEL[detail.badge]}
              </span>
            </div>

            <section className="grid grid-cols-2 gap-4 rounded-2xl border border-[#ECECEC] p-4">
              <Field label="الاسم الكامل">{detail.name}</Field>
              <Field label="تاريخ الميلاد">{day(detail.dateOfBirth)}</Field>
              <Field label="الهاتف">
                <span dir="ltr">{detail.user.phone}</span>
              </Field>
              <Field label="الحساب منذ">{day(detail.user.createdAt)}</Field>
              <Field label="التخصص الرئيسي">{detail.mainTradeLabel}</Field>
              <Field label="تخصصات إضافية">{detail.tradeLabels.join('، ')}</Field>
              <Field label="الخدمات">{detail.serviceLabels.join('، ')}</Field>
              <Field label="مناطق الخدمة">{detail.serviceAreas.join('، ')}</Field>
              <Field label="سنوات الخبرة">{detail.experienceYears ?? ''}</Field>
              <Field label="أُرسل في">{day(detail.submittedAt)}</Field>
              <div className="col-span-2">
                <Field label="النبذة">{detail.bio}</Field>
              </div>
              {detail.portfolio.length > 0 && (
                <div className="col-span-2 flex flex-wrap gap-2">
                  {detail.portfolio.map((url) => (
                    // eslint-disable-next-line @next/next/no-img-element -- public portfolio photos
                    <img key={url} src={url} alt="" className="size-20 rounded-lg object-cover" />
                  ))}
                </div>
              )}
              {detail.reviewIssues && Object.keys(detail.reviewIssues).length > 0 && (
                <div className="col-span-2">
                  <Field label="آخر ملاحظات المراجعة">
                    {Object.entries(detail.reviewIssues)
                      .map(([f, r]) => `${f}: ${r}`)
                      .join(' · ')}
                  </Field>
                </div>
              )}
            </section>

            {detail.checks.map((check, i) => (
              <CheckCard key={check.id} identityId={detail.identityId} check={check} latest={i === 0} canView={can('verifications.id_images')} />
            ))}
            {detail.checks.length === 0 && <p className="text-[14px] text-[#6B6A6A]">لم يُرسل تحقق الهوية.</p>}

            {canDecide && waiting && mode === null && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm('اعتماد مقدم الخدمة؟ سيظهر للعملاء بشارة «موثّق».'))
                      void decide(() => approveProvider(detail.identityId))
                  }}
                  className="h-10 rounded-xl bg-primary px-6 text-[13px] font-bold text-white disabled:opacity-40"
                >
                  اعتماد
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setMode('changes')}
                  className="h-10 rounded-xl border border-[#ECECEC] px-6 text-[13px] font-bold text-[#111111]"
                >
                  طلب تعديل
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setMode('reject')}
                  className="h-10 rounded-xl border border-red-200 px-6 text-[13px] font-bold text-red-600"
                >
                  رفض
                </button>
              </div>
            )}
            {canDecide && detail.status === 'CHANGES_REQUESTED' && mode === null && (
              <button
                type="button"
                onClick={() => setMode('reject')}
                className="h-10 self-start rounded-xl border border-red-200 px-6 text-[13px] font-bold text-red-600"
              >
                رفض
              </button>
            )}

            {mode === 'changes' && (
              <section className="flex flex-col gap-3 rounded-2xl border border-[#ECECEC] p-4">
                <p className="text-[13px] text-[#6B6A6A]">
                  اكتب سبب كل ما يجب تعديله؛ يظهر لمقدم الخدمة في التطبيق. ذكر أي من بيانات الهوية يطلب منه إرسال تحقق هوية جديد،
                  وإلا يُعتبر تحقق الهوية الحالي مقبولاً.
                </p>
                {[{ key: 'note', label: 'ملاحظة عامة' }, ...PROFILE_FIELDS, ...ID_FIELDS].map((f) => (
                  <label key={f.key} className="flex flex-col gap-1">
                    <span className="text-[12px] font-bold text-[#111111]">
                      {f.label}
                      {ID_FIELDS.some((x) => x.key === f.key) && ' (تحقق الهوية)'}
                    </span>
                    <input
                      value={issues[f.key] ?? ''}
                      maxLength={500}
                      onChange={(e) => setIssues({ ...issues, [f.key]: e.target.value })}
                      className="h-9 rounded-xl border border-[#ECECEC] px-3 text-[13px] outline-none focus:border-primary"
                    />
                  </label>
                ))}
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy || Object.keys(filled).length === 0}
                    onClick={() => void decide(() => requestProviderChanges(detail.identityId, filled))}
                    className="h-10 rounded-xl bg-primary px-6 text-[13px] font-bold text-white disabled:opacity-40"
                  >
                    إرسال طلب التعديل
                  </button>
                  <button type="button" onClick={() => setMode(null)} className="h-10 px-4 text-[13px] font-bold">
                    إلغاء
                  </button>
                </div>
              </section>
            )}

            {mode === 'reject' && (
              <section className="flex flex-col gap-3 rounded-2xl border border-red-100 p-4">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] font-bold text-[#111111]">سبب الرفض (يظهر لمقدم الخدمة)</span>
                  <textarea
                    rows={3}
                    value={reason}
                    maxLength={500}
                    onChange={(e) => setReason(e.target.value)}
                    className="rounded-xl border border-[#ECECEC] p-3 text-[13px] outline-none focus:border-primary"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy || !reason.trim()}
                    onClick={() => void decide(() => rejectProvider(detail.identityId, reason.trim()))}
                    className="h-10 rounded-xl bg-red-600 px-6 text-[13px] font-bold text-white disabled:opacity-40"
                  >
                    تأكيد الرفض
                  </button>
                  <button type="button" onClick={() => setMode(null)} className="h-10 px-4 text-[13px] font-bold">
                    إلغاء
                  </button>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function CheckCard({
  identityId,
  check,
  latest,
  canView,
}: {
  identityId: string
  check: ProviderCheck
  latest: boolean
  canView: boolean
}) {
  const [urls, setUrls] = useState<Partial<Record<IdImageSide, string>>>({})
  const [error, setError] = useState<string | null>(null)

  // Each image asked for is one audited view; the link lasts a minute and
  // is dropped when the panel closes
  const show = async (side: IdImageSide) => {
    setError(null)
    try {
      const url = await fetchIdImageUrl(identityId, check.id, side)
      setUrls((u) => ({ ...u, [side]: url }))
    } catch (e) {
      setError(apiError(e, 'تعذر عرض الصورة.'))
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-[#ECECEC] p-4" data-testid={`check-${check.id}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-bold text-[#111111]">
          تحقق الهوية {latest ? '(الأحدث)' : '(سابق)'}
        </h3>
        <span className="text-[12px] font-bold text-[#6B6A6A]">{PROVIDER_STATUS_LABEL[check.status]}</span>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="الرقم المدني">
          <span dir="ltr">{check.civilIdNumber}</span>
        </Field>
        <Field label="تاريخ انتهاء البطاقة">{day(check.civilIdExpiry)}</Field>
        <Field label="الإقرار (إقامة سارية ويحق له العمل)">{day(check.declarationAt)}</Field>
        <Field label="القرار">{day(check.reviewedAt)}</Field>
      </div>
      {check.issues && Object.keys(check.issues).length > 0 && (
        <Field label="مطلوب تعديل">
          {Object.entries(check.issues)
            .map(([f, r]) => `${f}: ${r}`)
            .join(' · ')}
        </Field>
      )}

      {check.imagesDeletedAt ? (
        <p className="text-[13px] text-[#6B6A6A]">حُذفت الصور في {day(check.imagesDeletedAt)} (بعد 90 يوماً من القرار). بقي القرار وبياناته.</p>
      ) : !canView ? (
        <p className="text-[13px] text-[#6B6A6A]">عرض صور البطاقة يحتاج صلاحية «عرض صور البطاقة المدنية لمقدمي الخدمة».</p>
      ) : (
        <>
          <p className="text-[12px] text-[#6B6A6A]">
            قارن الصورة بالبطاقة، والاسم، وتاريخ الانتهاء. كل عرض يُسجَّل في سجل العمليات.
            {check.imagesDeleteAfter && ` تُحذف الصور في ${day(check.imagesDeleteAfter)}.`}
          </p>
          <div className="grid grid-cols-3 gap-3">
            {SIDES.map((side) => (
              <div key={side} className="flex flex-col items-center gap-2">
                <span className="text-[12px] font-bold">{SIDE_LABEL[side]}</span>
                {urls[side] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- a 60-second signed link, not for next/image's cache
                  <img
                    src={urls[side]}
                    alt={SIDE_LABEL[side]}
                    referrerPolicy="no-referrer"
                    className="max-h-48 w-full rounded-lg border border-[#ECECEC] object-contain"
                  />
                ) : check.images[side] ? (
                  <button
                    type="button"
                    onClick={() => void show(side)}
                    className="flex h-24 w-full items-center justify-center gap-1 rounded-lg border border-dashed border-[#CCCCCC] text-[12px] font-bold text-primary"
                  >
                    <Eye className="size-4" />
                    عرض
                  </button>
                ) : (
                  <span className="text-[12px] text-[#6B6A6A]">غير موجودة</span>
                )}
              </div>
            ))}
          </div>
          {error && <p className="text-[13px] font-medium text-red-600">{error}</p>}
        </>
      )}
    </section>
  )
}
