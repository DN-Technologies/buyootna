'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icon from Figma */
import { useEffect, useState } from 'react'

export interface DeleteReviewDialogProps {
  open: boolean
  onClose: () => void
  // Rejects when the delete fails; the dialog stays open and says why
  onConfirm: () => Promise<void>
}

function errorText(err: unknown): string {
  const msg = (err as { response?: { data?: { message?: unknown } } })?.response
    ?.data?.message
  if (Array.isArray(msg)) return msg.join('، ')
  if (typeof msg === 'string' && msg) return msg
  return 'تعذر حذف التعليق، حاول مرة أخرى.'
}

// Figma 5634:112560
export default function DeleteReviewDialog({ open, onClose, onConfirm }: DeleteReviewDialogProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setBusy(false)
      setError(null)
    }
  }, [open])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    if (open) document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, busy, onClose])

  if (!open) return null

  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-60 font-['Cairo'] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={busy ? undefined : onClose} />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-review-title"
        aria-describedby="delete-review-text"
        className="relative bg-white rounded-xl w-full max-w-125 p-6 flex flex-col items-center gap-8"
        dir="rtl"
      >
        <div className="flex flex-col gap-1 items-center w-full">
          <div className="size-16 rounded-full bg-[#FFEBEB] flex items-center justify-center">
            <img src="/icons/confirm-delete.svg" width={32} height={32} alt="" />
          </div>
          <div className="flex flex-col gap-2 items-center text-center w-full">
            <h2 id="delete-review-title" className="text-[18px] font-bold leading-normal text-[#111111]">
              حذف التعليق نهائياً؟
            </h2>
            <p
              id="delete-review-text"
              className="text-[14px] leading-[1.5] tracking-[-0.408px] text-[#6B6A6A] [text-box:trim-both_cap_alphabetic]"
            >
              هل أنت متأكد من حذف هذا التعليق؟ هذا الإجراء سيؤدي إلى إزالة الرأي والتقييم المرتبط به نهائياً ولا
              يمكن التراجع عنه.
            </p>
            {error && (
              <p role="alert" className="text-[13px] font-medium text-[#9C1E28]">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 w-full">
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            className="flex-1 h-11.5 flex items-center justify-center rounded-3xl bg-[#9C1E28] text-white text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-[#7F1820] disabled:opacity-60 disabled:cursor-wait"
          >
            نعم، احذف
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 h-11.5 flex items-center justify-center rounded-3xl border border-[#E2E8F0] bg-white text-[#111111] text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-[#F8FAFC] disabled:opacity-60"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  )
}
