'use client'

import Link from 'next/link'
import { ShieldOff } from 'lucide-react'

/** A page the admin's roles don't open (the server would refuse its data anyway). */
export default function NoAccess({ homeHref }: { homeHref: string | null }) {
  return (
    <div
      className="bg-white border border-[#ECECEC] rounded-2xl py-24 flex flex-col items-center text-center font-['Cairo']"
      dir="rtl"
    >
      <div className="size-16 rounded-2xl bg-[#F8FAFC] border border-[#ECECEC] flex items-center justify-center mb-4">
        <ShieldOff className="w-8 h-8 stroke-[1.5] text-[#111111]" />
      </div>
      <h3 className="text-[18px] font-bold text-[#111111] mb-1.5">
        لا تملك صلاحية لهذه الصفحة
      </h3>
      <p className="text-[13px] text-[#6B6A6A] mb-4">
        اطلب من مالك اللوحة إسناد الدور المناسب لك.
      </p>
      {homeHref && (
        <Link
          href={homeHref}
          className="text-primary font-semibold text-[13px] hover:underline"
        >
          الانتقال إلى صفحة متاحة
        </Link>
      )}
    </div>
  )
}
