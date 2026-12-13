'use client'

import React, { useState } from 'react'
import { Loader2, Phone } from 'lucide-react'
import { sendUserPasswordResetLink } from '@/lib/admin-users'

// Figma 5634:71538. Owner decision D4a: a user without an email gets the
// same 60-minute link by SMS; the API sends it from phase 2, so until then
// the button stays disabled for phone-only users.

export interface ResetPasswordModalProps {
  user: {
    id: string
    name?: string
    email?: string
    phone?: string
    // ISO date; sent by the users list from phase 2
    passwordChangedAt?: string
  } | null
  isOpen: boolean
  onClose: () => void
  onSuccess: (email: string) => void
}

function plural(n: number, one: string, two: string, few: string) {
  if (n === 1) return one
  if (n === 2) return two
  return n <= 10 ? `${n} ${few}` : `${n} ${one}`
}

// «منذ 3 شهور», «منذ يومين», «اليوم»
export function timeAgo(iso: string, now = new Date()) {
  const days = Math.floor((now.getTime() - new Date(iso).getTime()) / 86400000)
  if (Number.isNaN(days)) return null
  if (days < 1) return 'اليوم'
  if (days < 30) return `منذ ${plural(days, 'يوم', 'يومين', 'أيام')}`
  if (days < 365) {
    const m = Math.floor(days / 30)
    return `منذ ${plural(m, 'شهر', 'شهرين', 'شهور')}`
  }
  const y = Math.floor(days / 365)
  return `منذ ${plural(y, 'سنة', 'سنتين', 'سنوات')}`
}

export default function ResetPasswordModal({
  user,
  isOpen,
  onClose,
  onSuccess,
}: ResetPasswordModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen || !user) return null

  // The list puts the phone (or «—») in `email` when there is none
  const email = user.email?.includes('@') ? user.email : undefined
  const phone =
    user.phone || (!email && user.email !== '—' ? user.email : undefined)
  const byEmail = !!email
  const lastChange = user.passwordChangedAt
    ? timeAgo(user.passwordChangedAt)
    : null

  const handleSend = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await sendUserPasswordResetLink(user.id)
      onSuccess(res.email || email || '')
      onClose()
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        'حدث خطأ أثناء إرسال رابط إعادة تعيين كلمة المرور'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 font-['Cairo']">
      <div
        className="fixed inset-0 bg-black/40"
        onClick={loading ? undefined : onClose}
      />

      <div
        className="relative bg-white rounded-xl p-6 w-full max-w-125 z-10 flex flex-col gap-8 items-center text-right animate-in fade-in zoom-in-95 duration-150"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-title"
        data-node-id="5634:71538"
      >
        <div className="flex flex-col gap-6 items-center w-full">
          <div className="flex flex-col gap-1 items-center w-full text-center">
            <div className="size-16 rounded-full bg-[#F9FAFE] p-3 flex items-center justify-center shrink-0">
              <img src="/icons/reset-lock.svg" width={32} height={32} alt="" />
            </div>
            <div className="flex flex-col gap-2 items-center w-full">
              <h3
                id="reset-title"
                className="text-[18px] font-bold leading-normal text-[#111111]"
              >
                إعادة تعيين كلمة المرور
              </h3>
              <p className="text-[14px] font-normal leading-[1.5] text-[#6B6A6A] [text-box:trim-both_cap_alphabetic]">
                هل أنت متأكد أنك تريد إعادة تعيين كلمة المرور لهذا المستخدم؟
                <br />
                {byEmail
                  ? 'سيتم إرسال رابط لإعادة التعيين إلى البريد الإلكتروني الخاص به.'
                  : 'سيتم إرسال رابط لإعادة التعيين إلى رقم هاتفه.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 w-full">
            <div className="bg-[#F9FAFE] rounded-lg px-3.5 py-3 flex items-center justify-between w-full">
              <span className="flex items-center gap-1">
                {byEmail ? (
                  <span className="size-4 flex items-center justify-center shrink-0">
                    <img
                      src="/icons/reset-mail.svg"
                      width={14.3333}
                      height={10.3333}
                      alt=""
                    />
                  </span>
                ) : (
                  <Phone className="size-4 text-[#111111] shrink-0" />
                )}
                <span
                  className="h-2.5 flex items-center text-[14px] font-normal leading-none text-[#1C1D1F] tracking-[-0.408px]"
                  dir="ltr"
                >
                  {email || phone || '—'}
                </span>
              </span>
              {lastChange && (
                <span className="flex items-center gap-1">
                  <img src="/icons/reset-clock.svg" width={16} height={16} alt="" />
                  <span className="h-2.5 flex items-center text-[14px] font-normal leading-none text-[#1C1D1F] tracking-[-0.408px]">
                    آخر تغيير لكلمة المرور: {lastChange}
                  </span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 w-full">
              <img src="/icons/reset-info.svg" width={16} height={16} alt="" />
              <p className="flex-1 h-2.5 flex items-center text-[13px] font-normal leading-none text-[#B97500] tracking-[-0.408px]">
                {byEmail
                  ? 'سيتم إرسال رابط صالح لمدة 60 دقيقة فقط إلى بريد المستخدم.'
                  : 'سيتم إرسال رابط صالح لمدة 60 دقيقة فقط إلى هاتف المستخدم.'}
              </p>
            </div>

            {!byEmail && (
              <p className="text-[12px] text-[#6B6A6A]">
                الإرسال برسالة نصية غير متاح بعد.
              </p>
            )}
            {error && (
              <p className="text-[12px] font-medium text-[#9C1E28]">{error}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 w-full">
          <button
            type="button"
            onClick={handleSend}
            disabled={loading || !byEmail}
            className="flex-1 h-12 rounded-3xl px-5 flex items-center justify-center gap-2 text-[14px] font-semibold text-white tracking-[0.28px] bg-primary hover:bg-[#1E4268] disabled:bg-[#A6A6A6] disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            إرسال رابط إعادة تعيين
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
      </div>
    </div>
  )
}
