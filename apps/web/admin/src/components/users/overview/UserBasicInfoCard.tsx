'use client'

import Skeleton from '@/components/ui/Skeleton'
import InfoIcon from './InfoIcon'

export interface UserBasicInfoCardProps {
  email: string
  fullName: string
  whatsapp: string
  phone: string
  accountType: string
  loading?: boolean
}

type Kind = 'mail' | 'user' | 'phone' | 'whatsapp'

function Field({
  label,
  value,
  icon,
  loading,
  last,
}: {
  label: string
  value: string
  icon: Kind
  loading: boolean
  last?: boolean
}) {
  return (
    <div className={`flex items-center gap-3 pr-5 pl-5.25 ${last ? '' : 'pb-7.5'}`}>
      <InfoIcon kind={icon} />
      <div className="flex-1 min-w-0 flex flex-col gap-2 items-start">
        <p className="text-[12px] font-normal leading-3.75 text-[#6B6A6A]">{label}</p>
        {loading ? (
          <Skeleton className="h-4 w-32" />
        ) : (
          <p className="h-2.5 flex items-center max-w-full">
            <span
              className="text-[14px] font-medium leading-[1.5] text-[#111111] tracking-[-0.408px] truncate"
              dir="auto"
            >
              {value || '—'}
            </span>
          </p>
        )}
      </div>
    </div>
  )
}

// Figma 10749:192714: two columns, a divider between them
export default function UserBasicInfoCard({
  email,
  fullName,
  whatsapp,
  phone,
  accountType,
  loading = false,
}: UserBasicInfoCardProps) {
  return (
    <div className="bg-white border border-[#ECECEC] rounded-lg w-full flex flex-col gap-5 pb-6" dir="rtl">
      <div className="border-b border-[#ECECEC] flex items-center h-14 px-5">
        <p className="font-semibold text-[16px] leading-[1.5] text-[#111111] tracking-[-0.408px]">
          البيانات الاساسية
        </p>
      </div>
      <div className="grid grid-cols-2">
        <div className="border-l border-[#ECECEC] flex flex-col">
          <Field label="الاسم الكامل" value={fullName} icon="user" loading={loading} />
          <Field label="رقم الهاتف" value={phone} icon="phone" loading={loading} />
          <Field label="نوع الحساب" value={accountType} icon="user" loading={loading} last />
        </div>
        <div className="flex flex-col">
          <Field label="البريد الإلكتروني" value={email} icon="mail" loading={loading} />
          <Field label="رقم الواتس اب" value={whatsapp} icon="whatsapp" loading={loading} last />
        </div>
      </div>
    </div>
  )
}
