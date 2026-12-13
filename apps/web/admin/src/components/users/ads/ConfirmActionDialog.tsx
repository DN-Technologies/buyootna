'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { useState } from 'react'

export type ConfirmActionType = 'delete' | 'hide' | 'republish'

export interface ConfirmActionPayload {
  reason: string
  notifyEmail: boolean
  notifyApp: boolean
}

// Figma 5634:112538 (delete), 5634:112642 (hide), 5634:112702 (republish)
const config: Record<
  ConfirmActionType,
  {
    icon: string
    iconWrapClassName: string
    title: string
    description: (ad: string) => string
    placeholder: string
    confirmLabel: string
    confirmClassName: string
  }
> = {
  delete: {
    icon: '/icons/confirm-delete.svg',
    iconWrapClassName: 'bg-[#FFEBEB]',
    title: 'حذف الإعلان نهائيا',
    description: (ad) =>
      `سيتم حذف اعلان “${ad}” من المنصة ولن يعود ظاهرًا للمستخدمين مرة اخري ولا يمكن التراجع عن هذا الإجراء.`,
    placeholder: 'سبب الحذف...',
    confirmLabel: 'حذف الاعلان',
    confirmClassName: 'bg-[#9C1E28] hover:bg-[#7F1820]',
  },
  hide: {
    icon: '/icons/confirm-hide.svg',
    iconWrapClassName: 'bg-[#F9FAFE]',
    title: 'اخفاء الاعلان',
    description: (ad) =>
      `سيتم اخفاء اعلان “${ad}” من المنصة ولن يعود ظاهرًا للمستخدمين مرة اخري.`,
    placeholder: 'سبب الاخفاء...',
    confirmLabel: 'اخفاء الاعلان',
    confirmClassName: 'bg-primary hover:bg-primary-dark',
  },
  republish: {
    icon: '/icons/confirm-republish.svg',
    iconWrapClassName: 'bg-[#F9FAFE]',
    title: 'اعادة نشر الاعلان',
    description: (ad) =>
      `هل انت متأكد من اعادة نشر اعلان “${ad}” سيظهر مرة اخرى في صفحة المالك وللمستخدمين.`,
    placeholder: 'السبب...',
    confirmLabel: 'اعادة نشر الاعلان',
    confirmClassName: 'bg-primary hover:bg-primary-dark',
  },
}

function errorText(err: unknown): string {
  const msg = (err as { response?: { data?: { message?: unknown } } })?.response
    ?.data?.message
  if (Array.isArray(msg)) return msg.join('، ')
  if (typeof msg === 'string' && msg) return msg
  return 'حدث خطأ أثناء تنفيذ الإجراء، حاول مرة أخرى.'
}

function NoticeOption({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label className="flex items-center gap-2 py-1 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <img
        src={checked ? '/icons/checkbox-sm-on.svg' : '/icons/checkbox-sm-off.svg'}
        width={16}
        height={16}
        alt=""
        className="shrink-0 rounded-sm peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40"
      />
      <span className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#6B6A6A]">
        {label}
      </span>
    </label>
  )
}

/**
 * The owner is told only on the channels ticked here, with the reason when
 * one is given (D33). The dialog stays open until the action succeeds and
 * shows the API's error when it fails.
 */
export default function ConfirmActionDialog({
  type,
  adLabel,
  referenceNumber,
  onClose,
  onConfirm,
}: {
  type: ConfirmActionType
  adLabel: string
  referenceNumber: number
  onClose: () => void
  onConfirm: (payload: ConfirmActionPayload) => Promise<void>
}) {
  const [reason, setReason] = useState('')
  const [notifyEmail, setNotifyEmail] = useState(false)
  const [notifyApp, setNotifyApp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const c = config[type]

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await onConfirm({ reason: reason.trim(), notifyEmail, notifyApp })
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={busy ? undefined : onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-action-title"
        className="bg-white rounded-xl p-6 flex flex-col gap-8 items-center w-full max-w-125 relative font-['Cairo']"
        dir="rtl"
      >
        <div className="flex flex-col gap-6 w-full">
          <div className="flex flex-col gap-1 items-center w-full">
            <div
              className={`size-16 rounded-full flex items-center justify-center shrink-0 ${c.iconWrapClassName}`}
            >
              <img src={c.icon} width={32} height={32} alt="" />
            </div>
            <div className="flex flex-col gap-2 items-center text-center w-full">
              <p
                id="confirm-action-title"
                className="text-[18px] font-bold leading-normal text-[#111111]"
              >
                {c.title}
              </p>
              <p className="text-[14px] leading-[1.5] tracking-[-0.408px] text-[#6B6A6A] [text-box:trim-both_cap_alphabetic]">
                {c.description(`${adLabel} برقم ${referenceNumber}#`)}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4 w-full">
            <label className="flex flex-col gap-3 h-29.75 w-full">
              <span className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#111111]">
                السبب&nbsp;<span className="text-[#A0A0A0]">(اختياري)</span>
              </span>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={c.placeholder}
                maxLength={500}
                className="flex-1 bg-white border border-[#ECECEC] rounded-lg px-3 py-3.5 w-full text-[14px] leading-[1.5] tracking-[-0.408px] text-[#111111] text-right placeholder:text-[#979797] resize-none focus:outline-none focus:border-primary"
              />
            </label>

            <div
              role="group"
              aria-labelledby="confirm-action-notice"
              className="flex flex-col gap-3 w-full"
            >
              <p
                id="confirm-action-notice"
                className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#111111]"
              >
                ارسال اشعار للمستخدم عبر :
              </p>
              <div className="flex flex-col gap-1">
                <NoticeOption
                  label="البريد الالكتروني."
                  checked={notifyEmail}
                  onChange={setNotifyEmail}
                />
                <NoticeOption
                  label="داخل التطبيق."
                  checked={notifyApp}
                  onChange={setNotifyApp}
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-[13px] font-medium text-[#9C1E28] text-right">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 w-full">
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className={`flex-1 h-11.5 flex items-center justify-center rounded-3xl text-white text-[14px] font-semibold tracking-[0.28px] cursor-pointer disabled:opacity-60 disabled:cursor-wait ${c.confirmClassName}`}
          >
            {c.confirmLabel}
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
