'use client'

import { useState } from 'react'
import { Loader2, ShieldCheck } from 'lucide-react'
import { errorMessage } from '@/lib/admin-two-step'

interface TwoStepCodeFormProps {
  onSubmit: (code: string) => Promise<void>
  onBackToLogin: () => void
}

/**
 * The sign-in step after the password when the admin has 2-step on: the
 * 6-digit code from the authenticator app, or one of the backup codes.
 */
export function TwoStepCodeForm({ onSubmit, onBackToLogin }: TwoStepCodeFormProps) {
  const [code, setCode] = useState('')
  const [useBackup, setUseBackup] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const value = code.trim()
    if (!useBackup && value.length !== 6) {
      setError('أدخل الرمز المكون من 6 أرقام من تطبيق المصادقة')
      return
    }
    if (useBackup && value.replace(/[\s-]/g, '').length !== 10) {
      setError('الرمز الاحتياطي من 10 أحرف، مثل ABCDE-FGH23')
      return
    }
    try {
      setError(null)
      setLoading(true)
      await onSubmit(value)
    } catch (err) {
      setError(errorMessage(err, 'رمز التحقق غير صحيح.'))
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-130 flex flex-col">
      <div className="mb-6 flex">
        <ShieldCheck className="w-8 h-8 text-[#111111]" />
      </div>

      <div className="w-full flex flex-col gap-5 text-right mb-16">
        <h1 className="text-2xl font-bold leading-snug text-[#111111] font-sans">
          التحقق بخطوتين
        </h1>
        <p className="text-[15px] font-semibold leading-6 tracking-[0.3px] text-[#6B6A6A]">
          {useBackup
            ? 'أدخل أحد الرموز الاحتياطية التي حفظتها عند تفعيل التحقق بخطوتين. كل رمز يُستخدم مرة واحدة.'
            : 'افتح تطبيق المصادقة على هاتفك وأدخل الرمز المكون من 6 أرقام لحساب بيوتنا.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="w-full flex flex-col gap-15.5">
        <div className="w-full flex flex-col gap-6">
          {error && (
            <div className="w-full rounded-lg bg-red-50 p-3.5 text-right text-sm text-red-600 border border-red-200">
              {error}
            </div>
          )}

          <div className="w-full flex flex-col gap-2.5 text-right">
            <label className="text-[14px] font-semibold text-[#111111]">
              {useBackup ? 'الرمز الاحتياطي' : 'رمز التحقق'}
            </label>
            <input
              type="text"
              inputMode={useBackup ? 'text' : 'numeric'}
              autoComplete="one-time-code"
              autoFocus
              maxLength={useBackup ? 11 : 6}
              value={code}
              onChange={(e) =>
                setCode(
                  useBackup
                    ? e.target.value.toUpperCase()
                    : e.target.value.replace(/\D/g, ''),
                )
              }
              placeholder={useBackup ? 'ABCDE-FGH23' : '000000'}
              dir="ltr"
              className="w-full h-11.5 rounded-lg border border-[#ECECEC] bg-white px-3.5 text-[14px] tracking-[0.3em] text-center text-[#111111] placeholder:text-[#979797] focus:border-primary focus:outline-none transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setUseBackup((v) => !v)
              setCode('')
              setError(null)
            }}
            className="self-end text-[14px] font-bold text-primary hover:underline"
          >
            {useBackup ? 'استخدام تطبيق المصادقة' : 'فقدت هاتفك؟ استخدم رمزاً احتياطياً'}
          </button>
        </div>

        <div className="w-full flex flex-col gap-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 flex items-center justify-center rounded-full bg-primary px-5 text-[14px] font-bold text-white shadow-sm hover:bg-primary/80 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 transition-all"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'تحقق'}
          </button>
          <button
            type="button"
            onClick={onBackToLogin}
            className="w-full h-12 flex items-center justify-center rounded-full text-primary text-[14px] font-bold hover:underline transition-all"
          >
            العودة الى تسجيل الدخول
          </button>
        </div>
      </form>
    </div>
  )
}
