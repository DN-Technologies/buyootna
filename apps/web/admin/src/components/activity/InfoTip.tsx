'use client'

import { Info } from 'lucide-react'

// ⓘ next to a number: what it counts, on hover or focus
export default function InfoTip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex align-middle" tabIndex={0} aria-label={text}>
      <Info className="h-3.5 w-3.5 text-[#A0A0A0]" aria-hidden />
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-5 z-20 hidden w-64 rounded-md border border-[#ECECEC] bg-white px-3 py-2 text-right text-[12px] font-normal leading-5 text-[#111111] shadow-lg group-hover:block group-focus:block"
      >
        {text}
      </span>
    </span>
  )
}
