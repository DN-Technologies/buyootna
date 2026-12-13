'use client'

import React from 'react'
import { PlanTiming } from './types'
import { Radio } from '../FigmaControls'
import SectionTitle from './SectionTitle'

interface TimingOptionsSectionProps {
  timing: PlanTiming
  onTimingChange: (timing: PlanTiming) => void
  mediumTitle?: boolean
}

const OPTIONS: [PlanTiming, string, string][] = [
  ['immediate', 'فورا', 'يتم تفعيل الباقة الجديدة مباشر، بالاضافة الى الباقة الحالية'],
  [
    'after_expiry',
    'بعد الانتهاء من الباقة الحالية',
    'سيتم تفعيل الباقة الجديدة تلقائيًا بعد انتهاء الباقة الحالية.',
  ],
]

// Figma 9051:41482
export default function TimingOptionsSection({
  timing,
  onTimingChange,
  mediumTitle = false,
}: TimingOptionsSectionProps) {
  return (
    <section className="flex flex-col gap-3.5 w-full">
      <SectionTitle medium={mediumTitle}>متى يبدأ تطبيق الباقة الجديدة؟</SectionTitle>
      <div className="flex flex-col gap-2.5 w-full">
        {OPTIONS.map(([value, title, desc]) => {
          const selected = timing === value
          return (
            <button
              key={value}
              type="button"
              onClick={() => onTimingChange(value)}
              aria-pressed={selected}
              className={`rounded-lg border px-3 py-3 flex items-start gap-2 text-right cursor-pointer ${
                selected
                  ? 'bg-[#F9FAFE] border-primary'
                  : 'bg-white border-[#ECECEC]'
              }`}
            >
              <span className="flex">
                <Radio checked={selected} />
              </span>
              <span className="flex-1 flex flex-col gap-3.5 leading-none">
                <span className="h-2.5 flex items-center text-[15px] font-medium text-[#111111] tracking-[0.3px]">
                  {title}
                </span>
                <span className="h-2.5 flex items-center text-[14px] font-normal text-[#6B6A6A] tracking-[-0.408px]">
                  {desc}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
