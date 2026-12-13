'use client'

import React from 'react'
import { Loader2 } from 'lucide-react'

interface DrawerFooterProps {
  onClose: () => void
  onSubmit: () => void
  isFormValid: boolean
  loading: boolean
}

// Figma 5634:70964
export default function DrawerFooter({
  onClose,
  onSubmit,
  isFormValid,
  loading,
}: DrawerFooterProps) {
  return (
    <div className="border-t border-[#ECECEC] px-5 py-4 flex gap-3 items-center shrink-0 bg-white">
      <button
        type="button"
        onClick={onSubmit}
        disabled={!isFormValid || loading}
        className="flex-1 h-12 rounded-3xl px-5 flex items-center justify-center gap-2 text-[14px] font-semibold text-white tracking-[0.28px] bg-primary border border-primary hover:bg-[#1E4268] disabled:bg-[#A6A6A6] disabled:border-[#A6A6A6] disabled:cursor-not-allowed cursor-pointer transition-colors"
      >
        {loading && <Loader2 className="size-4 animate-spin" />}
        اضافة الباقة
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
}
