'use client'

import React from 'react'

// Figma 5634:70903: who the plan is for and what they have now
interface UserInfoCardProps {
  name: string
  email: string
  accountType: string
  currentPlan?: string
  hasCurrentPlan: boolean
}

export default function UserInfoCard({
  name,
  email,
  accountType,
  currentPlan,
  hasCurrentPlan,
}: UserInfoCardProps) {
  return (
    <div className="bg-[#F9FAFE] rounded-lg px-5 py-4 flex flex-col gap-2.5 w-full shrink-0">
      <div className="flex items-start justify-between w-full">
        <div className="flex flex-col gap-1 text-right font-medium">
          <span className="text-[16px] leading-[1.3] text-[#111111]">
            {name}
          </span>
          <span className="text-[14px] leading-[16.5px] text-[#6B6A6A] tracking-[0.44px]">
            {email}
          </span>
        </div>
        <span className="w-11 px-2 py-1 flex items-center justify-center text-[14px] font-semibold leading-[1.2] text-[#111111] shrink-0">
          {accountType}
        </span>
      </div>

      <div className="flex items-center justify-between w-full">
        <span className="text-[13px] font-medium leading-[16.5px] text-[#6B6A6A] tracking-[0.44px]">
          الباقة الحالية :
        </span>
        {hasCurrentPlan ? (
          <span className="h-5 px-1.5 inline-flex items-center rounded bg-[#ECECEC] text-[12px] font-medium text-[#111111]">
            {currentPlan}
          </span>
        ) : (
          <span className="px-2 text-[12px] leading-[19.5px] text-[#6B6A6A]">
            ـــــــ
          </span>
        )}
      </div>
    </div>
  )
}
