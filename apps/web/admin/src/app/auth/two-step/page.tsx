'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import QRCode from 'qrcode'
import { Copy, Download, Loader2, ShieldCheck } from 'lucide-react'
import { getStoredUser, getToken, saveSession } from '@/lib/auth'
import {
  confirmTwoStep,
  errorMessage,
  fetchTwoStepStatus,
  renewBackupCodes,
  startTwoStepSetup,
  TwoStepStatus,
} from '@/lib/admin-two-step'
import { BuyootnaFullLogo } from '@/components/BuyootnaLogo'

const primaryBtn =
  'w-full h-12 flex items-center justify-center rounded-full bg-primary px-5 text-[14px] font-bold text-white shadow-sm hover:bg-primary/80 disabled:opacity-50 transition-all'
const linkBtn =
  'w-full h-12 flex items-center justify-center rounded-full text-primary text-[14px] font-bold hover:underline transition-all'
const codeInput =
  'w-full h-11.5 rounded-lg border border-[#ECECEC] bg-white px-3.5 text-[14px] tracking-[0.4em] text-center text-[#111111] placeholder:text-[#979797] focus:border-primary focus:outline-none transition-colors'

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('ar', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    calendar: 'gregory',
    numberingSystem: 'latn',
    timeZone: 'Asia/Kuwait',
  }).format(new Date(iso))
}

function ErrorBox({ text }: { text: string | null }) {
  if (!text) return null
  return (
    <div className="w-full rounded-lg bg-red-50 p-3.5 text-right text-sm text-red-600 border border-red-200">
      {text}
    </div>
  )
}

/** The 10 backup codes, shown once: copy or download them before going on. */
function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false)
  const text = codes.join('\n')
  return (
    <div className="flex flex-col gap-6">
      <p className="text-[15px] font-semibold leading-6 text-[#6B6A6A]">
        احفظ هذه الرموز في مكان آمن. إذا فقدت هاتفك تدخل بأحدها، وكل رمز يُستخدم مرة واحدة.
        لن تظهر مرة أخرى.
      </p>
      <div
        className="grid grid-cols-2 gap-2 rounded-xl border border-[#ECECEC] bg-[#F8FAFC] p-4 font-mono text-[15px] text-[#111111]"
        dir="ltr"
        data-testid="backup-codes"
      >
        {codes.map((c) => (
          <span key={c} className="text-center">
            {c}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(text).then(() => setCopied(true))
          }}
          className="flex-1 h-10 flex items-center justify-center gap-2 rounded-xl border border-[#ECECEC] text-[13px] font-semibold hover:bg-[#F8F9FA]"
        >
          <Copy className="w-4 h-4" />
          {copied ? 'تم النسخ' : 'نسخ'}
        </button>
        <a
          href={`data:text/plain;charset=utf-8,${encodeURIComponent(`Buyootna Admin backup codes\n\n${text}\n`)}`}
          download="buyootna-admin-backup-codes.txt"
          className="flex-1 h-10 flex items-center justify-center gap-2 rounded-xl border border-[#ECECEC] text-[13px] font-semibold hover:bg-[#F8F9FA]"
        >
          <Download className="w-4 h-4" />
          تنزيل
        </a>
      </div>
      <button type="button" onClick={onDone} className={primaryBtn}>
        حفظت الرموز، متابعة
      </button>
    </div>
  )
}

/**
 * «التحقق بخطوتين» for the signed-in admin (Super Admin plan P0-3): set it
 * up with an authenticator app, or, when it's on, get new backup codes.
 */
function TwoStepContent() {
  const router = useRouter()
  const [status, setStatus] = useState<TwoStepStatus | null>(null)
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null)
  const [code, setCode] = useState('')
  const [codes, setCodes] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    fetchTwoStepStatus()
      .then(setStatus)
      .catch((err) => {
        // The portal's 8 hours are up: sign in again
        if ((err as { response?: { status?: number } })?.response?.status === 401) {
          router.replace('/auth/login')
          return
        }
        setError(errorMessage(err, 'تعذر تحميل حالة التحقق بخطوتين.'))
      })
  }, [router])

  useEffect(() => {
    if (!getToken()) {
      router.replace('/auth/login')
      return
    }
    load()
  }, [load, router])

  const begin = async () => {
    try {
      setError(null)
      setBusy(true)
      const s = await startTwoStepSetup()
      const qr = await QRCode.toDataURL(s.otpauthUrl, { margin: 1, width: 220 })
      setSetup({ secret: s.secret, qr })
    } catch (err) {
      setError(errorMessage(err, 'تعذر بدء الإعداد، حاول مرة أخرى.'))
    } finally {
      setBusy(false)
    }
  }

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (code.length !== 6) {
      setError('أدخل الرمز المكون من 6 أرقام من التطبيق')
      return
    }
    try {
      setError(null)
      setBusy(true)
      const done = await confirmTwoStep(code)
      // The token now says 2-step was passed: keep it where the old one was
      const user = getStoredUser()
      if (user) saveSession(done.session.access_token, user, !!localStorage.getItem('token'))
      setCodes(done.backupCodes)
    } catch (err) {
      setError(errorMessage(err, 'رمز التحقق غير صحيح.'))
    } finally {
      setBusy(false)
    }
  }

  const renew = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setError(null)
      setBusy(true)
      setCodes((await renewBackupCodes(code)).backupCodes)
    } catch (err) {
      setError(errorMessage(err, 'رمز التحقق غير صحيح.'))
    } finally {
      setBusy(false)
    }
  }

  const header = (subtitle: string) => (
    <>
      <div className="mb-6 flex">
        <ShieldCheck className="w-8 h-8 text-[#111111]" />
      </div>
      <div className="w-full flex flex-col gap-5 text-right mb-10">
        <h1 className="text-2xl font-bold leading-snug text-[#111111] font-sans">
          التحقق بخطوتين
        </h1>
        <p className="text-[15px] font-semibold leading-6 text-[#6B6A6A]">{subtitle}</p>
      </div>
    </>
  )

  if (codes) {
    return (
      <div className="w-full max-w-130 flex flex-col">
        {header('الرموز الاحتياطية')}
        <BackupCodes
          codes={codes}
          onDone={() => {
            router.push('/')
          }}
        />
      </div>
    )
  }

  if (!status) {
    return (
      <div className="w-full max-w-130 flex flex-col gap-4">
        <ErrorBox text={error} />
        {!error && <Loader2 className="h-6 w-6 animate-spin text-primary" />}
      </div>
    )
  }

  if (status.enabled) {
    return (
      <div className="w-full max-w-130 flex flex-col">
        {header(
          `مفعّل${status.enabledAt ? ` منذ ${formatDate(status.enabledAt)}` : ''}. بقي لديك ${status.backupCodesLeft} من 10 رموز احتياطية.`,
        )}
        <form onSubmit={renew} className="flex flex-col gap-6">
          <ErrorBox text={error} />
          <div className="flex flex-col gap-2.5 text-right">
            <label className="text-[14px] font-semibold text-[#111111]">
              رموز احتياطية جديدة (الرموز القديمة تتوقف): أدخل رمزاً من التطبيق
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              dir="ltr"
              className={codeInput}
            />
          </div>
          <button type="submit" disabled={busy || code.length !== 6} className={primaryBtn}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : 'إنشاء رموز جديدة'}
          </button>
          <button type="button" onClick={() => router.push('/')} className={linkBtn}>
            العودة الى لوحة التحكم
          </button>
        </form>
      </div>
    )
  }

  const required = status.requiredNow
    ? 'التحقق بخطوتين مطلوب الآن لكل المشرفين. فعّله للمتابعة إلى لوحة التحكم.'
    : status.requiredFrom
      ? `سيصبح التحقق بخطوتين مطلوباً لكل المشرفين من ${formatDate(status.requiredFrom)}.`
      : null

  if (!setup) {
    return (
      <div className="w-full max-w-130 flex flex-col">
        {header(
          'بعد كلمة المرور يطلب الدخول رمزاً من تطبيق مصادقة على هاتفك (مثل Google Authenticator أو Microsoft Authenticator)، فلا يكفي من يعرف كلمة المرور وحدها.',
        )}
        <div className="flex flex-col gap-6">
          {required && (
            <div className="w-full rounded-lg bg-amber-50 p-3.5 text-right text-sm text-amber-800 border border-amber-200">
              {required}
            </div>
          )}
          <ErrorBox text={error} />
          <button type="button" onClick={begin} disabled={busy} className={primaryBtn}>
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : 'ابدأ الإعداد'}
          </button>
          {!status.requiredNow && (
            <button type="button" onClick={() => router.push('/')} className={linkBtn}>
              لاحقاً
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-130 flex flex-col">
      {header('امسح الرمز بتطبيق المصادقة، ثم أدخل الرمز المكون من 6 أرقام الذي يظهر فيه.')}
      <form onSubmit={confirm} className="flex flex-col gap-6">
        <div className="flex flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt="رمز QR لتطبيق المصادقة" width={220} height={220} />
          <p className="text-[13px] text-[#6B6A6A]">أو أدخل هذا المفتاح يدوياً:</p>
          <code
            className="rounded-lg bg-[#F8FAFC] border border-[#ECECEC] px-3 py-2 text-[13px] tracking-wider text-[#111111] break-all"
            dir="ltr"
          >
            {setup.secret.replace(/(.{4})/g, '$1 ').trim()}
          </code>
        </div>
        <ErrorBox text={error} />
        <div className="flex flex-col gap-2.5 text-right">
          <label className="text-[14px] font-semibold text-[#111111]">رمز التحقق</label>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
            dir="ltr"
            className={codeInput}
          />
        </div>
        <button type="submit" disabled={busy} className={primaryBtn}>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : 'تفعيل'}
        </button>
      </form>
    </div>
  )
}

export default function TwoStepPage() {
  return (
    <div className="min-h-screen w-full flex bg-white font-sans text-right" dir="rtl">
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 lg:px-16 bg-white">
        <TwoStepContent />
      </div>
      <div className="hidden lg:flex w-1/2 bg-primary items-center justify-center relative overflow-hidden">
        <div className="relative z-10 flex items-center justify-center p-12">
          <BuyootnaFullLogo className="w-70 h-auto" fill="#FFFFFF" />
        </div>
      </div>
    </div>
  )
}
