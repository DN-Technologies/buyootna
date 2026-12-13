'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */

export interface RequestsEmptyStateProps {
  typeFilter: 'all' | 'private' | 'public'
}

// Figma 5634:107135: the gold clipboard, title and line, no card around it
export default function RequestsEmptyState({
  typeFilter,
}: RequestsEmptyStateProps) {
  const emptyTitle =
    typeFilter === 'private'
      ? 'لا توجد طلبات خاصة'
      : typeFilter === 'public'
        ? 'لا توجد طلبات عامة'
        : 'لا توجد طلبات عروض أسعار'

  return (
    <div className="flex flex-col gap-3 items-center text-center w-full pt-16 pb-10 px-5">
      <div className="flex flex-col gap-2 items-center">
        <div className="w-[58.737px] h-15.5 flex items-center justify-center">
          <img src="/icons/empty-requests.svg" width={48.5895} height={53.8102} alt="" />
        </div>
        <img src="/icons/empty-shadow.svg" width={64} height={5} alt="" />
      </div>
      <div className="flex flex-col gap-2 items-center">
        <h4 className="text-[16px] font-bold leading-normal text-[#111111]">
          {emptyTitle}
        </h4>
        <p className="h-2.5 flex items-center text-[14px] font-semibold leading-none tracking-[0.28px] text-[#6B6A6A]">
          ستظهر الطلبات هنا فور اضافتها من المستخدم.
        </p>
      </div>
    </div>
  )
}
