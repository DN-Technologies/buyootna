'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */

interface UserAdsCreditCardProps {
  isFreeUsed?: boolean
  // Ads left in the paid bundles; null when the user has none
  basicLeft?: number | null
  // Featured ads left; null until the wallet sends them (phase 2, D30)
  featuredLeft?: number | null
}

function Credit({
  icon,
  bg,
  iconBg,
  top,
  bottom,
  topStrong,
}: {
  icon: string
  bg: string
  iconBg: string
  top: string
  bottom: string
  // The free-ad card puts its label on top and the bold value below
  topStrong?: boolean
}) {
  return (
    <div className={`flex-1 min-w-0 flex items-center gap-3 border border-[#ECECEC] rounded-md p-3 ${bg}`}>
      <span className={`size-[33.75px] rounded-[11.5px] flex items-center justify-center shrink-0 ${iconBg}`}>
        <img src={`/icons/${icon}.svg`} width={15} height={15} alt="" />
      </span>
      <div className="flex-1 min-w-0 flex flex-col gap-0.5 items-start text-[13px] whitespace-nowrap">
        {topStrong ? (
          <>
            <p className="font-medium leading-3.75 text-[#6B6A6A]">{top}</p>
            <p className="font-bold leading-[18.75px] text-[#111111]">{bottom}</p>
          </>
        ) : (
          <>
            <p className="font-medium leading-[18.75px] text-[#6B6A6A]">{top}</p>
            <p className="font-bold leading-3.75 text-[#111111]">{bottom}</p>
          </>
        )}
      </div>
    </div>
  )
}

// Figma 5634:106651: the note and three credits, full width, a line below
export default function UserAdsCreditCard({
  isFreeUsed = false,
  basicLeft = null,
  featuredLeft = null,
}: UserAdsCreditCardProps) {
  return (
    <div
      className="-mx-6 md:-mx-8 -mt-3 bg-white border-b border-[#ECECEC] flex flex-col gap-3.5 pt-3 pb-4 px-6 md:px-8"
      dir="rtl"
    >
      <p className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#6B6A6A] tracking-[-0.408px]">
        <span>
          الفرد يحصل على إعلان <span className="text-[#111111]">واحد مجاني</span> ثم يحتاج لشراء باقة إعلانات
        </span>
      </p>
      <div className="flex items-center gap-3 w-full">
        <Credit
          icon="credit-free"
          bg="bg-[rgba(241,245,249,0.5)]"
          iconBg="bg-[#F1F5F9]"
          top="الإعلان المجاني"
          bottom={isFreeUsed ? 'مستخدم' : 'غير مستخدم'}
          topStrong
        />
        <Credit
          icon="credit-basic"
          bg="bg-[rgba(173,70,255,0.05)]"
          iconBg="bg-[rgba(173,70,255,0.1)]"
          top={basicLeft == null ? '—' : String(basicLeft)}
          bottom="رصيد الاعلانات الاساسية"
        />
        <Credit
          icon="credit-featured"
          bg="bg-linear-to-l from-[rgba(250,204,21,0.05)] to-[rgba(255,141,40,0.05)]"
          iconBg="bg-linear-to-l from-[rgba(250,204,21,0.1)] to-[rgba(255,141,40,0.1)]"
          top={featuredLeft == null ? '—' : String(featuredLeft)}
          bottom="الاعلانات المميزة"
        />
      </div>
    </div>
  )
}
