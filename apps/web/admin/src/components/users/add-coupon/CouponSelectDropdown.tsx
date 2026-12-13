import React from 'react'
import { AvailableCoupon } from './types'

interface CouponSelectDropdownProps {
  coupons: AvailableCoupon[]
  loading: boolean
  selectedCoupon: AvailableCoupon | null
  isOpen: boolean
  onToggle: () => void
  onSelectCoupon: (coupon: AvailableCoupon) => void
  dropdownRef: React.RefObject<HTMLDivElement | null>
}

// Field Figma 5634:71569; open list 5634:71598
export const CouponSelectDropdown: React.FC<CouponSelectDropdownProps> = ({
  coupons,
  loading,
  selectedCoupon,
  isOpen,
  onToggle,
  onSelectCoupon,
  dropdownRef,
}) => (
  <div className="flex flex-col gap-3 w-full relative" ref={dropdownRef}>
    <span className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px]">
      اختر الكوبون
    </span>
    <button
      type="button"
      onClick={onToggle}
      className="w-full h-11.5 bg-white border border-[#ECECEC] rounded-lg px-3 flex items-center gap-2 cursor-pointer"
      aria-haspopup="listbox"
      aria-expanded={isOpen}
    >
      <span className="flex-1 text-right text-[14px] leading-none tracking-[-0.408px]">
        {selectedCoupon ? (
          <span className="text-[#111111]">
            {selectedCoupon.name}{' '}
            <span className="text-[#6B6A6A]">({selectedCoupon.code})</span>
          </span>
        ) : (
          <span className="text-[#979797]">اختر كود الخصم المناسب</span>
        )}
      </span>
      <img
        src="/icons/select-chevron.svg"
        width={14}
        height={14}
        alt=""
        className={isOpen ? 'rotate-180' : ''}
      />
    </button>

    {isOpen && (
      <div
        className="absolute top-full right-0 left-0 mt-1 bg-white border border-[#ECECEC] rounded-lg shadow-[0px_4px_6px_0px_rgba(130,130,130,0.2),0px_0px_1px_0px_rgba(130,130,130,0.32)] z-30 py-2 max-h-52 overflow-y-auto"
        role="listbox"
      >
        {loading ? (
          <p className="px-7 py-3 text-[14px] text-[#6B6A6A]">جاري التحميل...</p>
        ) : coupons.length === 0 ? (
          <p className="px-7 py-3 text-[14px] text-[#6B6A6A]">
            لا توجد كوبونات متاحة
          </p>
        ) : (
          coupons.map((coupon) => {
            const current = selectedCoupon?.id === coupon.id
            return (
              <button
                type="button"
                key={coupon.id}
                onClick={() => onSelectCoupon(coupon)}
                className={`w-full px-7 py-3 flex flex-col gap-0.5 items-start text-right cursor-pointer hover:bg-[#F9FAFE] ${
                  current ? 'bg-[#F9FAFE]' : ''
                }`}
                role="option"
                aria-selected={current}
              >
                <span className="text-[16px] font-medium leading-[1.3] text-[#111111]">
                  {coupon.name}
                </span>
                <span className="text-[14px] font-normal leading-normal text-[#6B6A6A] tracking-[-0.408px]">
                  {coupon.code}
                </span>
              </button>
            )
          })
        )}
      </div>
    )}
  </div>
)

export default CouponSelectDropdown
