'use client'

import React, { useState } from 'react'
import { Card } from '@buyootna/ui'

export interface ActivitySeries {
  key: string
  label: string
  color: string
  // One value per day; null is a gap (no data), not zero
  values: (number | null)[]
}

interface ActivityChartProps {
  days: string[]
  series: ActivitySeries[]
  title: string
  subtitle: string
}

// Same frame as the dashboard's RevenueChart (viewBox 800 x 240)
const CHART_LEFT = 60
const CHART_RIGHT = 720
const CHART_TOP = 16
const CHART_BOTTOM = 220

const shortDay = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`

export default function ActivityChart({ days, series, title, subtitle }: ActivityChartProps) {
  const maxVal = Math.max(1, ...series.flatMap((s) => s.values.map((v) => v ?? 0)))
  const step = days.length > 1 ? (CHART_RIGHT - CHART_LEFT) / (days.length - 1) : 0
  const x = (idx: number) => CHART_LEFT + idx * step
  const y = (v: number) => CHART_BOTTOM - (v / maxVal) * (CHART_BOTTOM - CHART_TOP)

  // Straight segments, broken where a value is missing
  const paths = series.map((s) => {
        let d = ''
        let drawing = false
        s.values.forEach((v, idx) => {
          if (v === null) {
            drawing = false
            return
          }
          d += `${drawing ? ' L' : ' M'} ${x(idx)},${y(v)}`
          drawing = true
        })
        return { ...s, d: d.trim() }
      })

  const [activeIdx, setActiveIdx] = useState(Math.max(days.length - 1, 0))

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const viewBoxX = ((e.clientX - rect.left) / rect.width) * 800
    let closest = 0
    let minDiff = Infinity
    days.forEach((_, idx) => {
      const diff = Math.abs(viewBoxX - x(idx))
      if (diff < minDiff) {
        minDiff = diff
        closest = idx
      }
    })
    setActiveIdx(closest)
  }

  const yAxisLabels = [1, 0.75, 0.5, 0.25, 0].map((frac) => ({
    val: Math.round(maxVal * frac),
    y: CHART_TOP + (1 - frac) * (CHART_BOTTOM - CHART_TOP) - 8,
  }))
  // About eight day labels, whatever the range
  const labelEvery = Math.max(1, Math.ceil(days.length / 8))
  const activeDay = days[activeIdx]

  return (
    <Card className="bg-white border-[#ECECEC] p-5 select-none relative overflow-hidden">
      <div className="flex items-start justify-between w-full pb-6 gap-4">
        <div className="space-y-1 text-right">
          <h3 className="font-['Cairo'] font-bold text-[16px] text-[#111111] leading-none">{title}</h3>
          <p className="font-['Cairo'] font-medium text-[13px] text-[#6b6a6a] leading-none">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5 font-['Cairo'] text-[12px] text-[#6B6A6A]">
              <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      <div className="relative w-full h-65 mt-2">
        {activeDay && (
          <div
            className="absolute bg-white border border-[#eceeef] shadow-lg rounded-md px-3 py-2.5 z-10 flex flex-col gap-1.5 pointer-events-none text-right border-solid"
            style={{
              left: `${(x(activeIdx) / 800) * 100}%`,
              top: '0%',
              transform: 'translate(-50%, -10%)',
            }}
          >
            <p className="font-['Cairo'] font-semibold text-[13px] text-[#111111] leading-none" dir="ltr">
              {activeDay}
            </p>
            {series.map((s) => (
              <div key={s.key} className="flex items-center justify-end gap-2 shrink-0">
                <span className="font-['Cairo'] text-[12px] text-[#111111]">
                  {s.values[activeIdx] === null ? '—' : s.values[activeIdx]!.toLocaleString('en-US')}
                </span>
                <span className="font-['Cairo'] text-[12px] text-[#6b6a6a]">{s.label}</span>
                <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
              </div>
            ))}
          </div>
        )}

        <svg className="w-full h-55" viewBox="0 0 800 240" preserveAspectRatio="none" onMouseMove={handleMouseMove}>
          {[0, 60, 120, 180, 240].map((gy) => (
            <line key={gy} x1="60" y1={gy} x2="720" y2={gy} stroke="#ECECEC" strokeDasharray="4 4" strokeWidth="1" />
          ))}
          {yAxisLabels.map((axis, idx) => (
            <text key={idx} x="745" y={axis.y} textAnchor="start" fill="#6B6A6A" className="font-sans text-[11px]">
              {axis.val.toLocaleString('en-US')}
            </text>
          ))}
          {paths.map((p) =>
            p.d ? <path key={p.key} d={p.d} fill="none" stroke={p.color} strokeWidth="2.5" /> : null,
          )}
          {activeDay && (
            <line
              x1={x(activeIdx)}
              y1="0"
              x2={x(activeIdx)}
              y2="240"
              stroke="#3B82F6"
              strokeWidth="1.5"
              strokeDasharray="2 2"
            />
          )}
          {series.map((s) => {
            const v = s.values[activeIdx]
            return v === null || v === undefined ? null : (
              <circle key={s.key} cx={x(activeIdx)} cy={y(v)} r="4.5" fill="#ffffff" stroke={s.color} strokeWidth="2" />
            )
          })}
        </svg>

        {/* Day labels under their points (about eight, plus the hovered one) */}
        <div className="absolute inset-x-0 bottom-0 h-5 select-none" dir="ltr">
          {days.map((day, idx) =>
            idx % labelEvery === 0 || idx === activeIdx ? (
              <span
                key={day}
                className={`absolute font-['Cairo'] text-[11px] font-medium -translate-x-1/2 ${
                  activeIdx === idx ? 'text-[#111111] font-bold' : 'text-[#A0A0A0]'
                }`}
                style={{ left: `${(x(idx) / 800) * 100}%` }}
              >
                {shortDay(day)}
              </span>
            ) : null,
          )}
        </div>
      </div>
    </Card>
  )
}
