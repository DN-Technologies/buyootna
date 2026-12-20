'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { History, ShieldAlert, ShieldCheck, X } from 'lucide-react'
import UserPagination from '@/components/users/UserPagination'
import {
  AdminAuditChainStatus,
  AdminAuditFilters,
  AdminAuditResponse,
  AdminAuditRow,
  fetchAudit,
  verifyAudit,
} from '@/lib/admin-audit'
import { AdminTeamMember, fetchAdminTeam } from '@/lib/admin-access'
import { AUDIT_ACTION_LABEL, AUDIT_TARGET_TYPE_LABEL } from '@/lib/log-labels'
import { useAdminAccess } from '@/components/access/AdminAccessContext'

const PAGE_SIZE = 20

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat('ar', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    calendar: 'gregory',
    numberingSystem: 'latn',
    timeZone: 'Asia/Kuwait',
  }).format(new Date(iso))
}

const inputClass =
  'h-10 px-3 bg-white border border-[#ECECEC] rounded-xl text-[13px] text-[#111111] focus:outline-none focus:border-primary'

/**
 * سجل العمليات on the new, append-only log (behind `admin-v2-access`):
 * filters on the server (who, what, which item, which days in Kuwait time),
 * the IP, and whether the hash chain is intact.
 */
export default function AuditLogView() {
  const { can } = useAdminAccess()
  const [filters, setFilters] = useState<AdminAuditFilters>({})
  const [draft, setDraft] = useState<AdminAuditFilters>({})
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<AdminAuditResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<AdminAuditRow | null>(null)
  const [chain, setChain] = useState<AdminAuditChainStatus | null>(null)
  const [chainError, setChainError] = useState(false)
  const [team, setTeam] = useState<AdminTeamMember[]>([])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    fetchAudit(filters, page, PAGE_SIZE)
      .then((res) => !cancelled && setResult(res))
      .catch(() => !cancelled && setError('تعذر تحميل السجل.'))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [filters, page])

  useEffect(() => {
    verifyAudit()
      .then(setChain)
      .catch(() => setChainError(true))
    // The actor list needs team.view; without it the actor is typed as an id
    if (can('team.view')) fetchAdminTeam().then(setTeam).catch(() => setTeam([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const apply = () => {
    setFilters(draft)
    setPage(1)
  }
  const reset = () => {
    setDraft({})
    setFilters({})
    setPage(1)
  }
  const set = (key: keyof AdminAuditFilters, value: string) =>
    setDraft((d) => ({ ...d, [key]: value || undefined }))

  return (
    <div className="space-y-4">
      <ChainBadge status={chain} failed={chainError} />

      <div className="bg-white border border-[#ECECEC] rounded-2xl p-4 flex flex-wrap items-end gap-3">
        <Field label="المشرف">
          {team.length > 0 ? (
            <select
              value={draft.actorUserId ?? ''}
              onChange={(e) => set('actorUserId', e.target.value)}
              className={`${inputClass} cursor-pointer`}
            >
              <option value="">الكل</option>
              {team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name || m.email || m.phone || m.id}
                </option>
              ))}
            </select>
          ) : (
            <input
              value={draft.actorUserId ?? ''}
              onChange={(e) => set('actorUserId', e.target.value)}
              placeholder="معرف المشرف"
              dir="ltr"
              className={inputClass}
            />
          )}
        </Field>
        <Field label="نوع الإجراء">
          <select
            value={draft.action ?? ''}
            onChange={(e) => set('action', e.target.value)}
            className={`${inputClass} cursor-pointer`}
          >
            <option value="">الكل</option>
            {Object.entries(AUDIT_ACTION_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="نوع العنصر">
          <select
            value={draft.targetType ?? ''}
            onChange={(e) => set('targetType', e.target.value)}
            className={`${inputClass} cursor-pointer`}
          >
            <option value="">الكل</option>
            {Object.entries(AUDIT_TARGET_TYPE_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="معرف العنصر">
          <input
            value={draft.targetId ?? ''}
            onChange={(e) => set('targetId', e.target.value)}
            dir="ltr"
            className={inputClass}
          />
        </Field>
        <Field label="معرف الحساب المعني">
          <input
            value={draft.targetUserId ?? ''}
            onChange={(e) => set('targetUserId', e.target.value)}
            dir="ltr"
            className={inputClass}
          />
        </Field>
        <Field label="من يوم">
          <input
            type="date"
            value={draft.fromDay ?? ''}
            onChange={(e) => set('fromDay', e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="إلى يوم">
          <input
            type="date"
            value={draft.toDay ?? ''}
            onChange={(e) => set('toDay', e.target.value)}
            className={inputClass}
          />
        </Field>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={apply}
            className="h-10 px-4 rounded-xl bg-primary text-white text-[13px] font-bold hover:bg-primary-dark"
          >
            تطبيق
          </button>
          <button
            type="button"
            onClick={reset}
            className="h-10 px-4 rounded-xl border border-[#ECECEC] text-[13px] font-semibold hover:bg-[#F8F9FA]"
          >
            مسح
          </button>
        </div>
      </div>

      {error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      ) : loading && !result ? (
        <div className="py-24 text-center text-[13px] text-[#6B6A6A]">جاري التحميل...</div>
      ) : !result || result.data.length === 0 ? (
        <div className="bg-white border border-[#ECECEC] rounded-2xl py-24 flex flex-col items-center text-center">
          <div className="size-16 rounded-2xl bg-[#F8FAFC] border border-[#ECECEC] flex items-center justify-center mb-4">
            <History className="w-8 h-8 stroke-[1.5] text-[#111111]" />
          </div>
          <h3 className="text-[18px] font-bold text-[#111111] mb-1.5">لا توجد عمليات</h3>
          <p className="text-[13px] text-[#6B6A6A]">لا شيء يطابق هذه الفلاتر.</p>
        </div>
      ) : (
        <div className="bg-white border border-[#ECECEC] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#ECECEC] text-[12px] font-bold text-[#6B6A6A]">
                  <th className="p-4">#</th>
                  <th className="p-4">الإجراء</th>
                  <th className="p-4">بواسطة</th>
                  <th className="p-4">الحساب</th>
                  <th className="p-4">العنصر</th>
                  <th className="p-4">IP</th>
                  <th className="p-4">التاريخ (الكويت)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECECEC] text-[13px] text-[#111111]">
                {result.data.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelected(row)}
                    className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <td className="p-4 text-[#6B6A6A]" dir="ltr">{row.seq}</td>
                    <td className="p-4 font-bold">{AUDIT_ACTION_LABEL[row.action] ?? row.action}</td>
                    <td className="p-4">
                      {row.actorType === 'SYSTEM'
                        ? 'النظام'
                        : (row.actor?.name ?? row.actor?.id ?? '—')}
                    </td>
                    <td className="p-4">
                      {row.targetUser ? (
                        <Link
                          href={`/users/${row.targetUser.id}?tab=logs`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-primary font-semibold hover:underline"
                        >
                          {row.targetUser.name ?? 'حساب محذوف'}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="p-4 text-[#6B6A6A]">
                      {row.targetType ? (AUDIT_TARGET_TYPE_LABEL[row.targetType] ?? row.targetType) : '—'}
                      {row.targetLabel ? <div className="text-[12px]">{row.targetLabel}</div> : null}
                    </td>
                    <td className="p-4 text-[#6B6A6A]" dir="ltr">{row.ip ?? '—'}</td>
                    <td className="p-4 text-[#6B6A6A]">{formatDateTime(row.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <UserPagination
            currentPage={result.meta.currentPage}
            totalPages={result.meta.totalPages}
            totalItems={result.meta.total}
            currentCount={result.data.length}
            itemLabel="عملية"
            onPageChange={setPage}
          />
        </div>
      )}

      {selected && <AuditRowDrawer row={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[12px] text-[#6B6A6A]">
      {label}
      {children}
    </label>
  )
}

function ChainBadge({ status, failed }: { status: AdminAuditChainStatus | null; failed: boolean }) {
  if (failed) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#ECECEC] text-[13px] text-[#6B6A6A]">
        تعذر فحص سلامة السجل
      </div>
    )
  }
  if (!status) {
    return <div className="text-[13px] text-[#6B6A6A]">جاري فحص سلامة السجل...</div>
  }
  return status.ok ? (
    <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#ECFDF3] border border-[#ABEFC6] text-[13px] text-[#067647] font-semibold">
      <ShieldCheck className="w-4 h-4" />
      السجل سليم ({status.checked} عملية فُحصت)
    </div>
  ) : (
    <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-[13px] text-red-700 font-semibold">
      <ShieldAlert className="w-4 h-4" />
      تنبيه: انقطاع في السجل عند العملية رقم {status.firstBrokenSeq}
      {status.problem === 'hash' ? ' (تغيّر محتواها)' : ' (حُذفت عملية قبلها أو أُضيفت)'}
    </div>
  )
}

function AuditRowDrawer({ row, onClose }: { row: AdminAuditRow; onClose: () => void }) {
  const fields: [string, string | null][] = [
    ['رقم العملية', row.seq],
    ['الإجراء', AUDIT_ACTION_LABEL[row.action] ?? row.action],
    ['بواسطة', row.actorType === 'SYSTEM' ? 'النظام' : (row.actor?.name ?? row.actor?.id ?? null)],
    ['أدوار المنفّذ وقتها', row.actorRoleKeys.length ? row.actorRoleKeys.join('، ') : null],
    ['IP', row.ip],
    ['المتصفح', row.userAgent],
    ['العنصر', row.targetType ? `${row.targetType} ${row.targetId ?? ''}`.trim() : null],
    ['الحساب المعني', row.targetUser ? `${row.targetUser.name ?? 'حساب محذوف'} (${row.targetUser.id})` : null],
    ['السبب', row.reason],
    ['التاريخ (الكويت)', formatDateTime(row.at)],
  ]
  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/40" dir="rtl" onClick={onClose}>
      <div
        className="w-full max-w-md h-full bg-white shadow-xl flex flex-col font-['Cairo']"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#ECECEC]">
          <h3 className="text-[16px] font-bold text-[#111111]">تفاصيل العملية</h3>
          <button type="button" onClick={onClose} className="text-[#6B6A6A] hover:text-[#111111]" aria-label="إغلاق">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3 overflow-y-auto text-[13px]">
          {fields.map(([label, value]) => (
            <div key={label}>
              <div className="text-[#6B6A6A] text-[12px]">{label}</div>
              <div className="text-[#111111] break-all">{value ?? '—'}</div>
            </div>
          ))}
          <div>
            <div className="text-[#6B6A6A] text-[12px] mb-1">التفاصيل</div>
            <pre className="bg-[#F8FAFC] border border-[#ECECEC] rounded-lg p-3 text-[12px] whitespace-pre-wrap break-all" dir="ltr">
              {row.metadata ? JSON.stringify(row.metadata, null, 2) : '—'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
