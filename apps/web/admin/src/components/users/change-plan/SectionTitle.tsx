'use client'

import React from 'react'

// Figma trims the text box: a 10px row with 14px bold text
export default function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="h-2.5 flex items-center text-[14px] font-bold leading-none text-[#111111] tracking-[-0.408px]">
      {children}
    </h3>
  )
}
