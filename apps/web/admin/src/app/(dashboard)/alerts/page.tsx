'use client'

import { useCallback, useEffect, useState } from 'react'

import PageHeader from '@/components/PageHeader'
import InfoTip from '@/components/activity/InfoTip'
import { useAdminAccess } from '@/components/access/AdminAccessContext'
import {
  AlertEvent,
  AlertEventState,
  AlertEventsPage,
  AlertRule,
  acknowledgeAlert,
  evaluateAlertsNow,
  fetchAlertEvents,
  fetchAlertRules,
  updateAlertRule,
} from '@/lib/admin-alerts'

const REFRESH_MS = 60_000

const INFO = {
  rules: 'يفحص الخادم هذه القواعد كل 5 دقائق (سجل العمليات كل ساعة). عند ظهور مشكلة جديدة يصل بريد واحد للمالكين، ثم لا يتكرر حتى تُحل المشكلة وتعود.',
  events: 'كل تنبيه يبقى «مفتوحاً» ما دامت المشكلة قائمة، ويُغلق وحده عندما تزول. «اطلعت عليه» يعني أن أحداً يتابعه. التنبيهات المغلقة تُحذف بعد 180 يوماً.',
}

const STATES: { key: AlertEventState; label: string }[] = [
  { key: 'open', label: 'مفتوحة' },
  { key: 'resolved', label: 'أُغلقت' },
  { key: 'all', label: 'الكل' },
]

const time = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Kuwait', hour12: false }) : '—'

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

function RuleRow({ rule, canEdit, onSaved }: { rule: AlertRule; canEdit: boolean; onSaved: () => void }) {
  const [threshold, setThreshold] = useState(rule.threshold?.toString() ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => setThreshold(rule.threshold?.toString() ?? ''), [rule.threshold])

  const save = (body: { enabled?: boolean; threshold?: number | null }) => {
    setBusy(true)
    setError(null)
    updateAlertRule(rule.key, body)
      .then(onSaved)
      .catch((e: { response?: { data?: { message?: string } } }) => setError(e.response?.data?.message ?? 'تعذر الحفظ'))
      .finally(() => setBusy(false))
  }
  const changed = rule.thresholdLabel !== null && threshold !== '' && Number(threshold) !== rule.threshold

  return (
    <tr className="border-t border-[#ECECEC] align-top">
      <td className="py-3">
        <p className="font-bold text-[#111111]">{rule.title}</p>
        <p className="text-[12px] text-[#6B6A6A]">{rule.description}</p>
        {!rule.available && <p className="text-[12px] text-[#8A5A00]">غير متاحة بعد: {rule.unavailableReason}</p>}
        {error && <p className="text-[12px] text-[#E5484D]">{error}</p>}
      </td>
      <td className="py-3 whitespace-nowrap">
        {rule.thresholdLabel === null ? (
          '—'
        ) : (
          <span className="flex items-center gap-2">
            <input
              type="number"
              dir="ltr"
              value={threshold}
              min={rule.minThreshold ?? undefined}
              max={rule.maxThreshold ?? undefined}
              disabled={!canEdit || !rule.available || busy}
              onChange={(e) => setThreshold(e.target.value)}
              className="h-8 w-20 rounded-lg border border-[#ECECEC] px-2 text-[13px]"
            />
            <span className="text-[12px] text-[#6B6A6A]">{rule.thresholdLabel}</span>
            {changed && canEdit && (
              <button type="button" disabled={busy} onClick={() => save({ threshold: Number(threshold) })} className="text-[12px] font-bold text-primary">
                حفظ
              </button>
            )}
          </span>
        )}
      </td>
      <td className="py-3">{rule.everyMinutes === 60 ? 'كل ساعة' : 'كل 5 دقائق'}</td>
      <td className="py-3">
        {rule.open > 0 ? <span className="font-bold text-[#E5484D]">{rule.open}</span> : <span className="text-[#A0A0A0]">0</span>}
      </td>
      <td className="py-3">
        <button
          type="button"
          disabled={!canEdit || !rule.available || busy}
          onClick={() => save({ enabled: !rule.enabled })}
          className={`rounded-full px-3 py-1 text-[12px] font-bold disabled:opacity-60 ${rule.enabled ? 'bg-[#E7F8F1] text-[#0E9F6E]' : 'bg-[#F1F1F1] text-[#6B6A6A]'}`}
        >
          {rule.enabled ? 'يعمل' : 'متوقف'}
        </button>
      </td>
    </tr>
  )
}

function EventRow({ event, canEdit, onAck }: { event: AlertEvent; canEdit: boolean; onAck: (id: string) => void }) {
  const open = event.resolvedAt === null
  return (
    <tr className="border-t border-[#ECECEC] align-top">
      <td className="py-2">
        <p className="font-bold text-[#111111]">{event.title}</p>
        <p className="text-[12px] text-[#6B6A6A]">{event.summary}</p>
      </td>
      <td className="py-2 whitespace-nowrap" dir="ltr">{time(event.firedAt)}</td>
      <td className="py-2 whitespace-nowrap">
        {open ? (
          <span className="rounded-full bg-[#FDECEC] px-2 py-0.5 text-[11px] font-bold text-[#E5484D]">مفتوح · آخر فحص {time(event.lastSeenAt)}</span>
        ) : (
          <span className="rounded-full bg-[#E7F8F1] px-2 py-0.5 text-[11px] font-bold text-[#0E9F6E]">أُغلق {time(event.resolvedAt)}</span>
        )}
      </td>
      <td className="py-2 text-[12px] text-[#6B6A6A]">{event.notifiedAt ? `أُرسل ${time(event.notifiedAt)}` : 'لم يُرسل بعد'}</td>
      <td className="py-2 text-[12px]">
        {event.ackAt ? (
          <span className="text-[#6B6A6A]">
            {event.ackBy?.name ?? 'مشرف'} · {time(event.ackAt)}
          </span>
        ) : canEdit ? (
          <button type="button" onClick={() => onAck(event.id)} className="font-bold text-primary">
            اطلعت عليه
          </button>
        ) : (
          '—'
        )}
      </td>
    </tr>
  )
}

/** «التنبيهات» (super-admin plan P2-6, behind admin-v2-alerts). */
export default function AlertsPage() {
  const { flag, can } = useAdminAccess()
  const enabled = flag('admin-v2-alerts')
  const canEdit = can('flags.edit')
  const [rules, setRules] = useState<AlertRule[] | null>(null)
  const [events, setEvents] = useState<AlertEventsPage | null>(null)
  const [state, setState] = useState<AlertEventState>('open')
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  const load = useCallback(() => {
    Promise.all([fetchAlertRules(), fetchAlertEvents(state, page)])
      .then(([r, e]) => {
        setRules(r)
        setEvents(e)
        setError(null)
      })
      .catch(() => setError('تعذر تحميل التنبيهات.'))
  }, [state, page])

  useEffect(() => {
    if (!enabled) return
    load()
    const id = setInterval(load, REFRESH_MS)
    return () => clearInterval(id)
  }, [enabled, load])

  if (!enabled)
    return <p className="p-6 text-right text-[14px] text-[#6B6A6A]" dir="rtl">هذه الصفحة غير مفعّلة لحسابك.</p>

  const openCount = rules?.reduce((n, r) => n + r.open, 0) ?? 0
  const checkNow = () => {
    setChecking(true)
    evaluateAlertsNow()
      .then(load)
      .catch(() => setError('تعذر الفحص الآن.'))
      .finally(() => setChecking(false))
  }
  const ack = (id: string) => {
    acknowledgeAlert(id).then(load).catch(load)
  }

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'التنبيهات']}
        title="التنبيهات"
        subtitle="مشاكل يراقبها الخادم وحده، ويرسل للمالكين بريداً عند ظهورها."
        showExport={false}
      />

      {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}

      {openCount > 0 && (
        <div className="rounded-xl border border-[#E5484D] bg-[#FDECEC] px-4 py-3 text-[14px] font-bold text-[#E5484D]">
          تنبيهات مفتوحة: {openCount}
        </div>
      )}

      {rules && (
        <Card
          title="القواعد"
          info={INFO.rules}
          actions={
            canEdit && (
              <button type="button" disabled={checking} onClick={checkNow} className="h-8 rounded-lg bg-primary px-4 text-[13px] font-bold text-white disabled:opacity-60">
                {checking ? 'جارٍ الفحص…' : 'افحص الآن'}
              </button>
            )
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-200 text-[13px]">
              <thead className="text-[#6B6A6A]">
                <tr>
                  <th className="py-2 text-right">القاعدة</th>
                  <th className="py-2 text-right">الحد</th>
                  <th className="py-2 text-right">الفحص</th>
                  <th className="py-2 text-right">مفتوحة</th>
                  <th className="py-2 text-right">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => (
                  <RuleRow key={r.key} rule={r} canEdit={canEdit} onSaved={load} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {events && (
        <Card
          title="سجل التنبيهات"
          info={INFO.events}
          actions={
            <div className="flex rounded-xl border border-[#ECECEC] bg-white p-1">
              {STATES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    setState(s.key)
                    setPage(1)
                  }}
                  className={`h-8 rounded-lg px-4 text-[13px] font-bold ${state === s.key ? 'bg-primary text-white' : 'text-[#111111]'}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          }
        >
          {events.data.length === 0 ? (
            <p className="text-[13px] text-[#A0A0A0]">{state === 'open' ? 'لا تنبيهات مفتوحة. كل شيء على ما يرام.' : 'لا شيء هنا.'}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-200 text-[13px]">
                <thead className="text-[#6B6A6A]">
                  <tr>
                    <th className="py-2 text-right">التنبيه</th>
                    <th className="py-2 text-right">بدأ</th>
                    <th className="py-2 text-right">الحالة</th>
                    <th className="py-2 text-right">البريد</th>
                    <th className="py-2 text-right">اطلع عليه</th>
                  </tr>
                </thead>
                <tbody>
                  {events.data.map((e) => (
                    <EventRow key={e.id} event={e} canEdit={canEdit} onAck={ack} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {events.meta.totalPages > 1 && (
            <div className="mt-3 flex items-center gap-3 text-[13px]">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="font-bold text-primary disabled:text-[#A0A0A0]">
                السابق
              </button>
              <span>
                {page} / {events.meta.totalPages}
              </span>
              <button type="button" disabled={page >= events.meta.totalPages} onClick={() => setPage(page + 1)} className="font-bold text-primary disabled:text-[#A0A0A0]">
                التالي
              </button>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
