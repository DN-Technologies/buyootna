'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

import PageHeader from '@/components/PageHeader'
import InfoTip from '@/components/activity/InfoTip'
import { useAdminAccess } from '@/components/access/AdminAccessContext'
import { kuwaitToday, shiftDay } from '@/lib/admin-activity'
import {
  AdminConversationRow,
  AdminConversationsOverview,
  ConversationSource,
  fetchConversations,
  fetchConversationsOverview,
} from '@/lib/admin-conversations'

const RANGES = [
  { days: 7, label: '7 أيام' },
  { days: 30, label: '30 يوماً' },
  { days: 90, label: '90 يوماً' },
]

const SOURCE: Record<ConversationSource, { label: string; color: string }> = {
  listing: { label: 'من إعلان', color: '#3B82F6' },
  request: { label: 'من طلب', color: '#12C281' },
  story: { label: 'رد على قصة', color: '#F5B846' },
  direct: { label: 'مباشرة', color: '#A0A0A0' },
}
const SOURCES = Object.keys(SOURCE) as ConversationSource[]

const TYPE_LABEL: Record<string, string> = {
  INDIVIDUAL: 'فرد',
  COMPANY: 'شركة',
  OFFICE: 'مكتب',
  PROVIDER: 'مزود خدمة',
}

const INFO = {
  privacy: 'هذه الصفحة لا تعرض أي نص من المحادثات ولا أي ملف أو موقع: فقط من تحدث مع من، ومتى، وكم رسالة. حسابات المشرفين والاختبار مستبعدة من الأرقام.',
  started: 'المحادثات التي بدأت في المدة بتوقيت الكويت، حسب مكان بدايتها: من صفحة إعلان، أو من طلب شركة، أو رداً على قصة، أو مباشرة من الملف الشخصي.',
  messages: 'كل الرسائل المرسلة في المدة (نص أو صورة أو ملف أو صوت…)، ومنها الوسائط.',
  proposals: 'العروض والمواعيد المرسلة داخل المحادثات في المدة، وكم منها قُبل.',
  reply: 'للمحادثات التي وصلت للنشاط التجاري في المدة (لم يبدأها هو): نسبة ما رد عليه خلال 24 ساعة من أول رسالة، ووسيط زمن أول رد، وعدد ما لم يرد عليه أبداً. الأسوأ أولاً.',
}

const num = (v: number) => v.toLocaleString('en-US')
const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`)
const hrs = (v: number | null) => (v === null ? '—' : `${v} س`)
const change = (c: number | null, cur: number) => (c === null ? (cur > 0 ? 'جديد' : '—') : `${c > 0 ? '+' : ''}${c}%`)
const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Kuwait', hour12: false }).slice(0, 17) : '—'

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

/** «المحادثات» (super-admin plan P2-4, behind admin-v2-conversations). Metadata only. */
export default function ConversationsPage() {
  const { flag, can } = useAdminAccess()
  const enabled = flag('admin-v2-conversations')
  const canList = can('users.view')
  const [rangeDays, setRangeDays] = useState(30)
  const [data, setData] = useState<AdminConversationsOverview | null>(null)
  const [rows, setRows] = useState<AdminConversationRow[] | null>(null)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled) return
    const to = kuwaitToday()
    setError(null)
    fetchConversationsOverview({ from: shiftDay(to, -(rangeDays - 1)), to })
      .then(setData)
      .catch(() => setError('تعذر تحميل المحادثات.'))
  }, [enabled, rangeDays])

  useEffect(() => {
    if (!enabled || !canList) return
    fetchConversations({ page, limit: 20 })
      .then((r) => {
        setRows(r.data)
        setPages(r.meta.totalPages)
      })
      .catch(() => setRows([]))
  }, [enabled, canList, page])

  if (!enabled)
    return <p className="p-6 text-right text-[14px] text-[#6B6A6A]" dir="rtl">هذه الصفحة غير مفعّلة لحسابك.</p>

  const peak = Math.max(1, ...(data?.days.map((d) => SOURCES.reduce((s, k) => s + d[k], 0)) ?? [0]))

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'المحادثات']}
        title="المحادثات"
        subtitle="كم يتحدث الناس، ومن أين تبدأ المحادثات، وسرعة رد الشركات والمكاتب. بلا أي نص من المحادثات."
        showExport={false}
      />

      <div className="flex items-center gap-2 rounded-xl border border-[#ECECEC] bg-[#F8FAFC] px-4 py-3 text-[13px] font-medium text-[#6B6A6A]">
        <InfoTip text={INFO.privacy} />
        المحادثات خاصة: هنا البيانات الوصفية فقط، لا نصوص ولا ملفات.
      </div>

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

      {data && (
        <>
          <div className="flex flex-wrap gap-4">
            <Kpi title="محادثات بدأت" value={num(data.started.current)} info={INFO.started} note={`${change(data.started.changePct, data.started.current)} · قبلها ${num(data.started.previous)}`} />
            <Kpi title="رسائل" value={num(data.messages.current)} info={INFO.messages} note={`${change(data.messages.changePct, data.messages.current)} · قبلها ${num(data.messages.previous)}`} />
            <Kpi title="عروض" value={num(data.proposals.offers.current.made)} info={INFO.proposals} note={`قُبل ${num(data.proposals.offers.current.accepted)} · قبلها ${num(data.proposals.offers.previous.made)}`} />
            <Kpi title="مواعيد" value={num(data.proposals.appointments.current.made)} info={INFO.proposals} note={`قُبل ${num(data.proposals.appointments.current.accepted)} · قبلها ${num(data.proposals.appointments.previous.made)}`} />
          </div>

          <Card title="المحادثات يومياً حسب مكان البداية" info={INFO.started}>
            <div className="mb-3 flex flex-wrap gap-4 text-[13px]">
              {SOURCES.map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className="size-3 rounded-sm" style={{ background: SOURCE[s].color }} />
                  {SOURCE[s].label}: <b>{num(data.started.bySource.current[s])}</b>
                </span>
              ))}
            </div>
            <div className="flex h-40 items-end gap-1" dir="ltr">
              {data.days.map((d) => {
                const total = SOURCES.reduce((s, k) => s + d[k], 0)
                return (
                  <div key={d.day} className="flex flex-1 flex-col-reverse overflow-hidden rounded-t" style={{ height: `${(total / peak) * 100}%` }} title={`${d.day}: ${total} محادثة · ${d.messages} رسالة`}>
                    {SOURCES.map((s) => (d[s] > 0 ? <div key={s} style={{ height: `${(d[s] / total) * 100}%`, background: SOURCE[s].color }} /> : null))}
                  </div>
                )
              })}
            </div>
          </Card>

          <Card title={`سرعة رد الشركات والمكاتب (${num(data.businessesTotal)})`} info={INFO.reply}>
            {data.businesses.length === 0 ? (
              <p className="text-[13px] text-[#A0A0A0]">لم تصل محادثات لأي نشاط تجاري في المدة.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-180 text-[13px]">
                  <thead className="text-[#6B6A6A]">
                    <tr>
                      <th className="py-2 text-right">النشاط</th>
                      <th className="py-2 text-right">وصلته</th>
                      <th className="py-2 text-right">رد خلال 24 ساعة</th>
                      <th className="py-2 text-right">وسيط أول رد</th>
                      <th className="py-2 text-right">بلا رد</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.businesses.map((b) => (
                      <tr key={b.identityId} className="border-t border-[#ECECEC]">
                        <td className="py-2">
                          <Link href={`/users/${b.userId}?identity=${b.identityId}`} className="font-bold text-primary">
                            {b.name ?? '—'}
                          </Link>
                          <span className="mr-2 text-[11px] text-[#A0A0A0]">{TYPE_LABEL[b.type] ?? b.type}</span>
                        </td>
                        <td className="py-2">{num(b.received)}</td>
                        <td className={`py-2 font-bold ${(b.replyRate24h ?? 0) < 0.5 ? 'text-[#E5484D]' : 'text-[#0E9F6E]'}`}>{pct(b.replyRate24h)}</td>
                        <td className="py-2">{hrs(b.medianFirstReplyHours)}</td>
                        <td className={`py-2 ${b.unanswered > 0 ? 'font-bold text-[#E5484D]' : ''}`}>{num(b.unanswered)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {canList && rows && (
        <Card title="أحدث المحادثات" info={INFO.privacy}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-200 text-[13px]">
              <thead className="text-[#6B6A6A]">
                <tr>
                  <th className="py-2 text-right">الأطراف</th>
                  <th className="py-2 text-right">البداية</th>
                  <th className="py-2 text-right">أُنشئت</th>
                  <th className="py-2 text-right">آخر رسالة</th>
                  <th className="py-2 text-right">رسائل · ملفات · عروض</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-t border-[#ECECEC]">
                    <td className="py-2">
                      {c.participants.map((p, i) => (
                        <span key={p.identityId}>
                          {i > 0 && <span className="mx-1 text-[#A0A0A0]">↔</span>}
                          <Link href={`/users/${p.userId}?identity=${p.identityId}`} className="text-primary">
                            {p.name ?? 'بلا اسم'}
                          </Link>
                          <span className="mr-1 text-[11px] text-[#A0A0A0]">{TYPE_LABEL[p.type] ?? p.type}</span>
                        </span>
                      ))}
                    </td>
                    <td className="py-2">{SOURCE[c.source].label}</td>
                    <td className="py-2" dir="ltr">{when(c.createdAt)}</td>
                    <td className="py-2" dir="ltr">{when(c.lastMessageAt)}</td>
                    <td className="py-2">{num(c.messages)} · {num(c.attachments)} · {num(c.proposals)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center gap-3 text-[13px]">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="font-bold text-primary disabled:text-[#A0A0A0]">السابق</button>
            <span>{page} / {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className="font-bold text-primary disabled:text-[#A0A0A0]">التالي</button>
          </div>
        </Card>
      )}
    </div>
  )
}
