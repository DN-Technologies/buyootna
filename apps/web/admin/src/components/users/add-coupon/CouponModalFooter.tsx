import React from 'react'
import { Loader2 } from 'lucide-react'

interface CouponModalFooterProps {
  onClose: () => void
  onSubmit: () => void
  canSubmit: boolean
  loading: boolean
}

// Figma 5634:71595: «ارسال الكوبون» on the right
export const CouponModalFooter: React.FC<CouponModalFooterProps> = ({
  onClose,
  onSubmit,
  canSubmit,
  loading,
}) => (
  <div className="flex items-center gap-3 w-full">
    <button
      type="button"
      onClick={onSubmit}
      disabled={!canSubmit || loading}
      className="flex-1 h-12 rounded-3xl px-5 flex items-center justify-center gap-2 text-[14px] font-semibold text-white tracking-[0.28px] bg-primary hover:bg-[#1E4268] disabled:bg-[#A6A6A6] disabled:cursor-not-allowed cursor-pointer transition-colors"
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      ارسال الكوبون
    </button>
    <button
      type="button"
      onClick={onClose}
      disabled={loading}
      className="flex-1 h-11.5 rounded-3xl px-5 bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[14px] font-semibold text-[#111111] tracking-[0.28px] cursor-pointer transition-colors"
    >
      إلغاء
    </button>
  </div>
)

export default CouponModalFooter
