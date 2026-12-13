'use client'

import Skeleton from '@/components/ui/Skeleton'
import InfoIcon from './InfoIcon'

export interface UserActivityInfoCardProps {
  lastActivity: string
  lastLogin: string
  joinedAt: string
  loading?: boolean
}

// Figma 10749:192770
export default function UserActivityInfoCard({
  lastActivity,
  lastLogin,
  joinedAt,
  loading = false,
}: UserActivityInfoCardProps) {
  const items = [
    { label: 'تاريخ الانضمام', value: joinedAt },
    { label: 'اخر تسجيل دخول', value: lastLogin },
    { label: 'آخر نشاط', value: lastActivity },
  ]

  return (
    <div className="bg-white border border-[#ECECEC] rounded-lg w-full flex flex-col gap-5 pb-6" dir="rtl">
      <div className="border-b border-[#ECECEC] flex items-center h-14 px-5">
        <p className="font-semibold text-[16px] leading-[1.5] text-[#111111] tracking-[-0.408px]">
          معلومات النشاط
        </p>
      </div>
      <div className="flex items-start gap-2 px-5">
        {items.map((item) => (
          <div key={item.label} className="flex-1 min-w-0 flex items-center gap-2.5">
            <InfoIcon kind="calendar" />
            <div className="flex-1 min-w-0 flex flex-col gap-2 items-start">
              <p className="text-[13px] font-medium leading-[1.2] text-[#6B6A6A]">{item.label}</p>
              {loading ? (
                <Skeleton className="h-4 w-28" />
              ) : (
                <p className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px] whitespace-nowrap">
                  {item.value || '—'}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
