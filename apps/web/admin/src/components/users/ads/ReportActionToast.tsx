'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icon from Figma */
import { useEffect } from 'react'

export interface ToastState {
  message: string
  onUndo?: () => void
}

// Figma 5634:112806. Closing a report has no «تراجع»: the API can't reopen
// one yet (D32, phase 2); the button shows only when a caller passes onUndo.
export default function ReportActionToast({
  toast,
  onDismiss,
  placement = 'sheet',
}: {
  toast: ToastState
  onDismiss: () => void
  // At the top of a sheet, or of the page (a tab)
  placement?: 'sheet' | 'page'
}) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 5000)
    return () => clearTimeout(timer)
  }, [toast, onDismiss])

  return (
    <div
      role="status"
      className={`${placement === 'page' ? 'fixed top-24 z-60' : 'absolute top-4 z-30'} left-1/2 -translate-x-1/2 w-111.25 max-w-[calc(100%-2rem)] bg-white border border-[#15A72B] rounded-lg px-4 py-1.5 flex items-center gap-2 shadow-[0_2px_1px_rgba(33,37,41,0.06),0_0_0.5px_rgba(33,37,41,0.08)] font-['Cairo']`}
      dir="rtl"
    >
      <div className="flex-1 flex items-center gap-2.5 py-2 min-w-0">
        <img
          src="/icons/toast-success.svg"
          width={23.5014}
          height={24}
          alt=""
          className="shrink-0"
        />
        <p className="text-[16px] font-medium leading-[1.3] text-[#111111] flex-1 text-right">
          {toast.message}
        </p>
      </div>
      {toast.onUndo && (
        <button
          type="button"
          onClick={() => {
            toast.onUndo?.()
            onDismiss()
          }}
          className="text-[16px] font-bold leading-normal text-primary cursor-pointer shrink-0"
        >
          تراجع
        </button>
      )}
    </div>
  )
}
