'use client'

import { useState } from 'react'
import { Card } from '@buyootna/ui'
import { LifecycleWeek } from '@/lib/admin-growth'

export const LIFECYCLE_PARTS = [
  { key: 'new', label: 'جدد', color: '#3B82F6' },
  { key: 'returning', label: 'عائدون', color: '#12C281' },
  { key: 'resurrecting', label: 'رجعوا بعد غياب', color: '#F5B846' },
  { key: 'dormant', label: 'غابوا', color: '#E5484D' },
] as const

const W = 800
const H = 260
const LEFT = 48
const RIGHT = 784
const TOP = 16
const BOTTOM = 232

const shortDay = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`

/**
 * Weekly lifecycle bars: new, returning and resurrecting stacked above
 * zero, dormant below it. Weeks whose week before isn't in the history are
 * drawn faded (resurrecting / dormant can't be told apart there).
 */
export default function LifecycleBars({ weeks }: { weeks: LifecycleWeek[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const up = weeks.map((w) => w.new + w.returning + w.resurrecting)
  const maxUp = Math.max(1, ...up)
  const maxDown = Math.max(0, ...weeks.map((w) => w.dormant))
  const total = maxUp + maxDown
  const zero = TOP + ((BOTTOM - TOP) * maxUp) / total
  const scale = (v: number) => ((BOTTOM - TOP) * v) / total
  const slot = weeks.length ? (RIGHT - LEFT) / weeks.length : 0
  const bar = Math.min(44, slot * 0.6)
  const shown = hover === null ? weeks[weeks.length - 1] : weeks[hover]

  return (
    <Card className="border border-[#ECECEC] bg-white p-5 shadow-none" dir="rtl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[16px] font-bold text-[#111111]">دورة الحسابات أسبوعياً</p>
          <p className="text-[13px] text-[#6B6A6A]">الأسابيع تبدأ السبت، بتوقيت الكويت</p>
        </div>
        <div className="flex flex-wrap gap-3 text-[12px] text-[#6B6A6A]">
          {LIFECYCLE_PARTS.map((p) => (
            <span key={p.key} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />
              {p.label}
            </span>
          ))}
        </div>
      </div>
      {shown && (
        <p className="mb-2 text-[13px] text-[#111111]">
          <span dir="ltr">{shown.weekStart}</span>
          {shown.partial ? ' (حتى الآن)' : ''}: جدد {shown.new} · عائدون {shown.returning} · رجعوا بعد غياب{' '}
          {shown.resurrecting} · غابوا {shown.dormant}
          {!shown.complete && <span className="text-[#A0A0A0]"> · الأسبوع السابق قبل بدء السجل</span>}
        </p>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" direction="ltr" onMouseLeave={() => setHover(null)}>
        <line x1={LEFT} x2={RIGHT} y1={zero} y2={zero} stroke="#C8C8C8" />
        <text x={LEFT - 8} y={TOP + 4} textAnchor="end" fontSize="11" fill="#A0A0A0">
          {maxUp}
        </text>
        <text x={LEFT - 8} y={zero + 4} textAnchor="end" fontSize="11" fill="#A0A0A0">
          0
        </text>
        {maxDown > 0 && (
          <text x={LEFT - 8} y={BOTTOM} textAnchor="end" fontSize="11" fill="#A0A0A0">
            −{maxDown}
          </text>
        )}
        {weeks.map((w, i) => {
          const cx = LEFT + slot * i + slot / 2
          let y = zero
          const opacity = w.complete ? 1 : 0.4
          return (
            <g key={w.weekStart} opacity={opacity} onMouseEnter={() => setHover(i)}>
              <rect x={cx - slot / 2} y={TOP} width={slot} height={BOTTOM - TOP} fill="transparent" />
              {LIFECYCLE_PARTS.filter((p) => p.key !== 'dormant').map((p) => {
                const h = scale(w[p.key])
                y -= h
                return <rect key={p.key} x={cx - bar / 2} y={y} width={bar} height={h} fill={p.color} />
              })}
              <rect x={cx - bar / 2} y={zero} width={bar} height={scale(w.dormant)} fill="#E5484D" />
              <text x={cx} y={H - 6} textAnchor="middle" fontSize="11" fill={hover === i ? '#111111' : '#6B6A6A'}>
                {shortDay(w.weekStart)}
              </text>
            </g>
          )
        })}
      </svg>
    </Card>
  )
}
