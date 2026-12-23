'use client'

import { Card } from '@buyootna/ui'
import InfoTip from '@/components/activity/InfoTip'

export interface BarSegment {
  key: string
  label: string
  color: string
}

export interface BarColumn {
  label: string
  // Segment key -> value; a negative value draws below zero (dormant)
  values: Record<string, number>
  // Faded: its numbers are incomplete
  muted?: boolean
  note?: string
}

/** Stacked columns in hand-drawn SVG (no chart library, plan D11). */
export default function StackedBars({
  title,
  info,
  segments,
  columns,
  format = (v) => v.toLocaleString('en-US'),
}: {
  title: string
  info: string
  segments: BarSegment[]
  columns: BarColumn[]
  format?: (v: number) => string
}) {
  const up = columns.map((c) => segments.reduce((s, g) => s + Math.max(0, c.values[g.key] ?? 0), 0))
  const down = columns.map((c) => segments.reduce((s, g) => s + Math.min(0, c.values[g.key] ?? 0), 0))
  const maxUp = Math.max(1, ...up)
  const maxDown = Math.max(0, ...down.map((d) => -d))
  const H = 200
  const zero = (maxUp / (maxUp + maxDown)) * H
  const scale = H / (maxUp + maxDown)
  const slot = 660 / Math.max(columns.length, 1)
  const width = Math.min(44, slot * 0.6)

  return (
    <Card className="bg-white border-[#ECECEC] p-5 select-none">
      <div className="flex items-start justify-between gap-4 pb-4">
        <h3 className="flex items-center gap-1.5 font-['Cairo'] font-bold text-[16px] text-[#111111]">
          {title}
          <InfoTip text={info} />
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          {segments.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5 font-['Cairo'] text-[12px] text-[#6B6A6A]">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>
      <svg className="w-full h-56" viewBox="0 0 720 230" preserveAspectRatio="none" direction="ltr">
        <line x1="40" y1={zero + 5} x2="710" y2={zero + 5} stroke="#ECECEC" />
        {columns.map((c, i) => {
          const cx = 50 + i * slot + (slot - width) / 2
          let top = zero + 5
          let bottom = zero + 5
          return (
            <g key={c.label} opacity={c.muted ? 0.4 : 1}>
              <title>
                {`${c.label}${c.note ? ` (${c.note})` : ''}\n${segments
                  .map((s) => `${s.label}: ${format(c.values[s.key] ?? 0)}`)
                  .join('\n')}`}
              </title>
              {segments.map((s) => {
                const v = c.values[s.key] ?? 0
                if (v === 0) return null
                const h = Math.abs(v) * scale
                const y = v > 0 ? (top -= h) : bottom
                if (v < 0) bottom += h
                return <rect key={s.key} x={cx} y={y} width={width} height={h} fill={s.color} rx="2" />
              })}
            </g>
          )
        })}
      </svg>
      <div className="flex justify-between px-2 pt-1" dir="ltr">
        {columns.map((c) => (
          <span key={c.label} className="flex-1 text-center font-['Cairo'] text-[11px] text-[#A0A0A0]">
            {c.label}
          </span>
        ))}
      </div>
    </Card>
  )
}
