import React from 'react'
import { Checkbox } from '../FigmaControls'

interface CouponNotificationSectionProps {
  isMulti: boolean
  notifyEmail: boolean
  notifyApp: boolean
  onToggleEmail: () => void
  onToggleApp: () => void
}

// Figma 5634:71586
export const CouponNotificationSection: React.FC<
  CouponNotificationSectionProps
> = ({ isMulti, notifyEmail, notifyApp, onToggleEmail, onToggleApp }) => {
  const rows: [string, boolean, () => void][] = [
    ['البريد الالكتروني.', notifyEmail, onToggleEmail],
    ['داخل التطبيق.', notifyApp, onToggleApp],
  ]
  return (
    <div className="flex flex-col gap-3 w-full">
      <span className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px]">
        {isMulti ? 'ارسال اشعار للمستخدمين عبر :' : 'ارسال اشعار للمستخدم عبر :'}
      </span>
      <div className="flex flex-col gap-1 items-start">
        {rows.map(([label, checked, toggle]) => (
          <button
            key={label}
            type="button"
            onClick={toggle}
            aria-pressed={checked}
            className="flex items-center gap-2 py-1 cursor-pointer"
          >
            <Checkbox checked={checked} />
            <span className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#6B6A6A] tracking-[-0.408px]">
              {label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default CouponNotificationSection
