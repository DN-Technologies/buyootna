'use client'

import React, { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { UserRow, formatRegistrationDate } from './UserTable'

export interface BlockUserModalProps {
  user: UserRow | null
  isOpen: boolean
  onClose: () => void
  onConfirm: (
    user: UserRow,
    reason?: string,
    sendEmail?: boolean,
    preventNewAccount?: boolean,
  ) => Promise<void> | void
}

export default function BlockUserModal({
  user,
  isOpen,
  onClose,
  onConfirm,
}: BlockUserModalProps) {
  const [reason, setReason] = useState('')
  const [sendNotification, setSendNotification] = useState(false)
  const [preventNewAccount, setPreventNewAccount] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen || !user) return null

  const handleConfirm = async () => {
    try {
      setLoading(true)
      await onConfirm(
        user,
        reason.trim() || undefined,
        sendNotification,
        preventNewAccount,
      )
      setReason('')
      setSendNotification(false)
      setPreventNewAccount(false)
      onClose()
    } catch (err) {
      console.error('Failed to block user:', err)
    } finally {
      setLoading(false)
    }
  }

  const displayName = user.name || user.email.split('@')[0] || 'المستخدم'
  const hasPlan =
    user.subscriptionPlan &&
    user.subscriptionPlan !== '—' &&
    user.subscriptionPlan !== 'العادية'
  // The end date comes with phase 2 (D19: a ban freezes the plan)
  const planEnd = user.planExpiresAt
    ? ` ينتهي في ${formatRegistrationDate(user.planExpiresAt)}`
    : ''

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 font-['Cairo']">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />

      {/* Modal Container matching Figma Node 5634:70377 */}
      <div
        className="relative bg-white rounded-xl p-6 w-full max-w-125 shadow-2xl z-10 flex flex-col gap-8 items-center text-right animate-in fade-in zoom-in-95 duration-150"
        dir="rtl"
        data-node-id="5634:70377"
        data-name="banned user"
      >
        <div
          className="flex flex-col gap-6 items-center w-full"
          data-node-id="5634:70378"
        >
          {/* Header Icon & Texts */}
          <div
            className="flex flex-col gap-1 items-center justify-center w-full text-center"
            data-node-id="5634:70379"
            data-name="page title"
          >
            {/* Circular Badge */}
            <div
              className="bg-[#FFEBEB] rounded-full p-3 size-16 flex items-center justify-center shrink-0"
              data-node-id="5634:70380"
            >
              <img src="/icons/ban-warning.svg" width={32} height={32} alt="" />
            </div>

            <div className="flex flex-col gap-2 items-center text-center w-full">
              <h3
                className="text-[18px] font-bold text-[#111111] leading-normal"
                data-node-id="5634:70383"
              >
                هل تريد حظر المستخدم؟
              </h3>
              <p
                className="text-[14px] font-normal text-[#6B6A6A] leading-[1.5] tracking-[-0.408px] [text-box:trim-both_cap_alphabetic]"
                data-node-id="5634:70384"
              >
                {hasPlan
                  ? `هل أنت متأكد من حظر “${displayName}” ؟ هذا المستخدم لديه اشتراك “الباقة ${user.subscriptionPlan}”${planEnd}. هل تريد الاستمرار في الحظر ؟`
                  : `هل أنت متأكد من حظر “${displayName}” ؟ لن يتمكن المستخدم من تسجيل الدخول أو استخدام المنصة حتى يتم رفع الحظر.`}
              </p>
            </div>
          </div>

          {/* Form Fields & Checkboxes */}
          <div
            className="flex flex-col gap-4 items-start w-full text-right"
            data-node-id="5634:70385"
          >
            {/* السبب (اختياري) */}
            <label className="flex flex-col gap-3 w-full">
              <span
                className="h-2.5 flex items-center gap-1 text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px]"
                data-node-id="I5634:70386;301:27756"
              >
                <span>السبب</span>
                <span className="text-[#A0A0A0]">(اختياري)</span>
              </span>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="سبب الحظر..."
                rows={3}
                className="w-full h-24.25 px-3 py-3.5 bg-white border border-[#ECECEC] rounded-lg text-[14px] text-right text-[#111111] placeholder:text-[#979797] resize-none focus:outline-none focus:border-[#9C1E28] transition-colors"
              />
            </label>

            {/* Checkboxes */}
            <div className="flex flex-col gap-1.5 w-full">
              {/* ارسال اشعار للمستخدم عبر البريد الالكتروني */}
              <label
                className="flex items-center gap-2 py-1 cursor-pointer select-none group"
                data-node-id="5634:70388"
              >
                <input
                  type="checkbox"
                  checked={sendNotification}
                  onChange={(e) => setSendNotification(e.target.checked)}
                  className="sr-only"
                />
                <img
                  src={sendNotification ? '/icons/checkbox-sm-on.svg' : '/icons/checkbox-sm-off.svg'}
                  width={16}
                  height={16}
                  alt=""
                  className="shrink-0"
                />
                <span
                  className="text-[14px] font-medium text-[#111111] tracking-[-0.408px]"
                  data-node-id="5634:70389"
                >
                  ارسال اشعار للمستخدم عبر البريد الالكتروني.
                </span>
              </label>

              {/* منع إنشاء حساب جديد بنفس البريد */}
              <label
                className="flex items-center gap-2 py-1 cursor-pointer select-none group"
                data-node-id="5634:70391"
              >
                <input
                  type="checkbox"
                  checked={preventNewAccount}
                  onChange={(e) => setPreventNewAccount(e.target.checked)}
                  className="sr-only"
                />
                <img
                  src={preventNewAccount ? '/icons/checkbox-sm-on.svg' : '/icons/checkbox-sm-off.svg'}
                  width={16}
                  height={16}
                  alt=""
                  className="shrink-0"
                />
                <span
                  className="text-[14px] font-medium text-[#111111] tracking-[-0.408px]"
                  data-node-id="5634:70392"
                >
                  منع إنشاء حساب جديد بنفس البريد.
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Action Buttons (Figma Node 5634:70394) */}
        <div
          className="flex gap-3 items-center justify-between w-full"
          data-node-id="5634:70394"
        >
          {/* Primary Button: حظر المستخدم */}
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            className="flex-1 h-12 bg-[#9C1E28] hover:bg-[#7D161F] text-white font-semibold text-[14px] tracking-[0.28px] rounded-3xl transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
            data-node-id="5634:70396"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري الحظر...</span>
              </>
            ) : (
              <span>حظر المستخدم</span>
            )}
          </button>

          {/* Secondary Button: إلغاء */}
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 h-11.5 bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#111111] font-semibold text-[14px] tracking-[0.28px] rounded-3xl transition-colors cursor-pointer flex items-center justify-center"
            data-node-id="5634:70395"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  )
}
