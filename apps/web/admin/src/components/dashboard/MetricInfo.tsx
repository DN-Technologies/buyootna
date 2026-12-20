'use client'

import { useEffect, useRef, useState } from 'react'
import { Info } from 'lucide-react'
import type { MetricDefinition } from '@/lib/dashboard-definitions'

interface MetricInfoProps {
  title: string
  definition: MetricDefinition
  // «آخر تحديث», already formatted; omitted while nothing has loaded
  updatedAt?: string
}

const ROWS: { key: keyof MetricDefinition; label: string }[] = [
  { key: 'what', label: 'ما هو' },
  { key: 'source', label: 'المصدر' },
  { key: 'calculation', label: 'طريقة الحساب' },
  { key: 'period', label: 'الفترة' },
  { key: 'comparison', label: 'المقارنة' },
]

/** ⓘ next to a number: what it is, where it comes from and how it's counted. */
export default function MetricInfo({ title, definition, updatedAt }: MetricInfoProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <span ref={ref} className="relative inline-flex">
      <button
        type="button"
        aria-label={`تعريف: ${title}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="text-[#9A9A9A] hover:text-[#15304D] cursor-pointer"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={title}
          className="absolute top-6 right-0 z-30 w-72 bg-white border border-[#ECECEC] shadow-lg rounded-lg p-3 flex flex-col gap-2 text-right"
          dir="rtl"
        >
          <p className="font-['Cairo'] font-bold text-[13px] text-[#111111]">{title}</p>
          {ROWS.map((row) => (
            <div key={row.key} className="flex flex-col gap-0.5">
              <span className="font-['Cairo'] font-semibold text-[11px] text-[#6B6A6A]">
                {row.label}
              </span>
              <span className="font-['Cairo'] text-[12px] leading-normal text-[#111111]">
                {definition[row.key]}
              </span>
            </div>
          ))}
          {updatedAt && (
            <p className="font-['Cairo'] text-[11px] text-[#6B6A6A] border-t border-[#ECECEC] pt-2">
              آخر تحديث {updatedAt}
            </p>
          )}
        </div>
      )}
    </span>
  )
}
