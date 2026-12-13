import React from 'react'
import { CouponModalTargetUser } from './types'

interface SelectedUsersSectionProps {
  users: CouponModalTargetUser[]
  isExpanded: boolean
  onToggleExpand: () => void
  onRemoveUser: (userId: string) => void
}

// Figma 5634:71641 (collapsed) and 5634:71685 (open)
export const SelectedUsersSection: React.FC<SelectedUsersSectionProps> = ({
  users,
  isExpanded,
  onToggleExpand,
  onRemoveUser,
}) => {
  if (users.length <= 1) return null

  return (
    <div className="bg-[#F9FAFE] flex flex-col gap-3 px-4 py-2 rounded-lg w-full">
      <div className="flex items-center w-full">
        <span className="flex-1 h-2.5 flex items-center text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px]">
          تم تحديد {users.length} مستخدمًا
        </span>
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={isExpanded}
          className="flex items-center gap-1.5 h-8 px-2 rounded-3xl cursor-pointer"
        >
          <span className="text-[14px] font-bold text-primary tracking-[-0.408px]">
            {isExpanded ? 'اخفاء القائمة' : 'عرض القائمة'}
          </span>
          {isExpanded && (
            <img
              src="/icons/list-collapse.svg"
              width={14}
              height={14}
              alt=""
              className="-scale-y-100"
            />
          )}
        </button>
      </div>

      {isExpanded && (
        <div className="bg-white border border-[#ECECEC] rounded-lg w-full max-h-52.5 overflow-y-auto pr-0 pl-3.5">
          <ul className="flex flex-col gap-4 py-3.5">
            {users.map((u) => {
              const name = u.name || u.email || '—'
              const role = (u as any).accountType || (u as any).role || 'فرد'
              return (
                <li key={u.id} className="flex items-center gap-2">
                  <span className="flex-1 flex items-start gap-2 pr-3.5">
                    <span className="size-8 rounded-full bg-[#BEEFB9] flex items-center justify-center shrink-0 text-[11.6px] font-medium text-[#0F1828]">
                      {name.trim().charAt(0)}
                    </span>
                    <span className="flex flex-col gap-1.5 items-start">
                      <span className="h-2.5 flex items-center text-[14px] font-semibold leading-none text-[#111111] tracking-[0.28px]">
                        {name}
                      </span>
                      <span className="text-[13px] font-medium leading-[16.5px] text-[#6B6A6A]">
                        {role}
                      </span>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveUser(u.id)}
                    className="size-8 rounded flex items-center justify-center cursor-pointer hover:bg-[#F8FAFC]"
                    aria-label={`إزالة ${name}`}
                  >
                    <img src="/icons/list-remove.svg" width={14} height={14} alt="" />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

export default SelectedUsersSection
