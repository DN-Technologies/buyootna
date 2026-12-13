import React from 'react'

interface CouponModalHeaderProps {
  isMulti: boolean
  targetCount: number
}

// Figma 5634:71562
export const CouponModalHeader: React.FC<CouponModalHeaderProps> = ({
  isMulti,
  targetCount,
}) => (
  <div className="flex flex-col gap-1 items-center text-center w-full">
    <div className="bg-[#F9FAFE] p-3 flex items-center justify-center size-16 rounded-full shrink-0">
      <img src="/icons/coupon-tag.svg" width={32} height={32} alt="" />
    </div>
    <div className="flex flex-col gap-2 items-center w-full">
      <h3 className="text-[18px] font-bold leading-[34px] text-[#111111]">
        منح كوبون خصم
      </h3>
      <p className="text-[14px] font-normal leading-[1.5] text-[#6B6A6A] tracking-[-0.408px] [text-box:trim-both_cap_alphabetic]">
        {isMulti
          ? `اختر كود الخصم المناسب لتطبيقه على ${targetCount} مستخدمًا للاشتراك القادم.`
          : 'اختر كود الخصم المناسب لتطبيقه على اشتراك المستخدم القادم'}
      </p>
    </div>
  </div>
)

export default CouponModalHeader
