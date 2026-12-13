'use client'

import React from 'react'

// Figma trims the text box: a 10px row with 14px text, bold in the list's
// شراء باقة frames, medium in the details page's تغيير الباقة (6105:73828)
export default function SectionTitle({
  children,
  medium = false,
}: {
  children: React.ReactNode
  medium?: boolean
}) {
  return (
    <h3 className={`h-2.5 flex items-center text-[14px] ${medium ? 'font-medium' : 'font-bold'} leading-none text-[#111111] tracking-[-0.408px]`}>
      {children}
    </h3>
  )
}
