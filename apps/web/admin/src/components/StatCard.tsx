'use client'

import React, { type ReactNode } from 'react'
import { ArrowUpRight, ArrowDownRight } from 'lucide-react'

export interface StatCardProps {
  title: string
  count: number | string
  change?: string
  // 'none': the badge without an arrow (e.g. «جديد»)
  trend?: 'up' | 'down' | 'none'
  variant?: 'green' | 'red' | 'orange'
  // 'filled': grey, no border (the users list, Figma 5634:68354)
  surface?: 'outlined' | 'filled'
  // Shown after the title, e.g. the dashboard's ⓘ definition
  info?: ReactNode
}

export default function StatCard({
  title,
  count,
  change,
  trend = 'up',
  variant = 'green',
  surface = 'outlined',
  info,
}: StatCardProps) {
  const variantStyles = {
    green: {
      bg: 'bg-[rgba(18,194,129,0.1)]',
      text: 'text-[#018B1B]',
    },
    red: {
      bg: 'bg-[#FEF3F2]',
      text: 'text-[#9C1E28]',
    },
    orange: {
      bg: 'bg-[rgba(245,184,70,0.1)]',
      text: 'text-[#DB9718]',
    },
  }

  const currentVariant = variantStyles[variant] || variantStyles.green

  return (
    <div
      className={`${
        surface === 'filled'
          ? 'bg-[#F8FAFC]'
          : 'bg-white border border-[#ECECEC]'
      } rounded-lg p-4 flex flex-col gap-2 flex-1 min-w-55 select-none`}
      dir="rtl"
    >
      {/* Header Row matching Figma 5634:69058 */}
      <div className="flex items-center justify-between w-full">
        {/* Title (Right side in RTL) */}
        <div className="flex items-center gap-1">
          <p className="font-['Cairo'] font-medium text-[14px] leading-[1.2] text-[#6B6A6A]">
            {title}
          </p>
          {info}
        </div>

        {/* Badge (Left side in RTL) matching Figma 5634:69059 */}
        {change && (
          <div
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded-md ${currentVariant.bg}`}
          >
            {trend === 'up' && (
              <ArrowUpRight className={`w-3 h-3 ${currentVariant.text}`} />
            )}
            {trend === 'down' && (
              <ArrowDownRight className={`w-3 h-3 ${currentVariant.text}`} />
            )}
            <span
              className={`font-['Inter'] font-medium text-[11px] leading-[16.5px] ${currentVariant.text}`}
            >
              {change}
            </span>
          </div>
        )}
      </div>

      {/* Value Row matching Figma 5634:69067 */}
      <div className="flex items-center justify-start w-full">
        <span className="font-['Cairo'] font-bold text-[24px] leading-[1.4] text-[#111111] text-right">
          {count}
        </span>
      </div>
    </div>
  )
}
