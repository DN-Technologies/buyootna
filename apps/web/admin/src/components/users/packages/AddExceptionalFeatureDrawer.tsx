'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { useEffect, useRef, useState } from 'react'
import { grantExceptionalFeature } from '@/lib/admin-plans'
import { Checkbox } from '../FigmaControls'

export interface AddExceptionalFeatureDrawerProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  userId: string
  identityId?: string
}

function errorText(err: unknown): string {
  const msg = (err as { response?: { data?: { message?: unknown } } })?.response
    ?.data?.message
  if (Array.isArray(msg)) return msg.join('، ')
  if (typeof msg === 'string' && msg) return msg
  return 'تعذر منح المميزات، حاول مرة أخرى.'
}

const label =
  'h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#111111]'
const box =
  'h-11.5 w-full flex items-center gap-2 bg-white border border-[#ECECEC] rounded-lg px-3 focus-within:border-primary'

// A whole number, with the frame's up/down caret (top half +1, bottom −1)
function NumberField({
  name,
  placeholder,
  value,
  onChange,
}: {
  name: string
  placeholder: string
  value: string
  onChange: (v: string) => void
}) {
  const step = (d: number) =>
    onChange(String(Math.max(0, (Number(value) || 0) + d)))
  return (
    <div className="flex flex-col gap-3 w-full">
      <label className={label}>{name}</label>
      <div className={box}>
        <input
          type="text"
          inputMode="numeric"
          aria-label={name}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') step(1)
            if (e.key === 'ArrowDown') step(-1)
          }}
          placeholder={placeholder}
          className="flex-1 min-w-0 bg-transparent text-[14px] leading-[1.5] tracking-[-0.408px] text-[#111111] text-right placeholder:text-[#979797] focus:outline-none"
        />
        <span className="relative size-5 shrink-0">
          <img src="/icons/caret-up-down.svg" width={20} height={20} alt="" />
          <button
            type="button"
            aria-label={`زيادة ${name}`}
            onClick={() => step(1)}
            className="absolute inset-x-0 top-0 h-1/2 cursor-pointer"
          />
          <button
            type="button"
            aria-label={`إنقاص ${name}`}
            onClick={() => step(-1)}
            className="absolute inset-x-0 bottom-0 h-1/2 cursor-pointer"
          />
        </span>
      </div>
    </div>
  )
}

// Figma 9062:138895 (owner decision D37: as the frame, no toggles)
export default function AddExceptionalFeatureDrawer({
  open,
  onClose,
  onSuccess,
  userId,
  identityId,
}: AddExceptionalFeatureDrawerProps) {
  const [adsCount, setAdsCount] = useState('')
  const [featuredAdsCount, setFeaturedAdsCount] = useState('')
  const [photosCount, setPhotosCount] = useState('')
  const [durationDays, setDurationDays] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [notifyEmail, setNotifyEmail] = useState(false)
  const [notifyApp, setNotifyApp] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dateRef = useRef<HTMLInputElement>(null)

  // Opens empty each time
  useEffect(() => {
    if (!open) return
    setAdsCount('')
    setFeaturedAdsCount('')
    setPhotosCount('')
    setDurationDays('')
    setExpiryDate('')
    setNotifyEmail(false)
    setNotifyApp(false)
    setError(null)
  }, [open])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose()
    }
    if (open) document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose, submitting])

  if (!open) return null

  const n = (v: string) => (v !== '' && Number(v) > 0 ? Number(v) : undefined)
  // Something to grant; the date alone only limits what is granted
  const isFormValid =
    !!n(adsCount) || !!n(featuredAdsCount) || !!n(photosCount) || !!n(durationDays)

  const today = new Date()
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const shownDate = expiryDate ? expiryDate.split('-').reverse().join('/') : ''

  const handleSubmit = async () => {
    if (!isFormValid || submitting) return
    setSubmitting(true)
    setError(null)
    try {
      await grantExceptionalFeature(userId, {
        identityId,
        adsCount: n(adsCount),
        featuredAdsCount: n(featuredAdsCount),
        photosCount: n(photosCount),
        durationDays: n(durationDays),
        expiryDate: expiryDate || undefined,
        notifyEmail,
        notifyApp,
      })
      onSuccess()
      onClose()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 font-['Cairo'] flex" dir="rtl">
      <div className="absolute inset-0 bg-black/40" onClick={() => !submitting && onClose()} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="إضافة ميزة استثنائية"
        className="relative bg-white w-full max-w-125 h-full z-10 flex flex-col text-right"
      >
        <div className="flex-1 overflow-y-auto flex flex-col gap-4 pb-6">
          <div className="border-b border-[#ECECEC] p-5 flex items-start gap-1.5">
            <div className="flex-1 flex flex-col gap-1">
              <h2 className="text-[16px] font-bold leading-7.5 text-[#111111]">
                إضافة ميزة استثنائية
              </h2>
              <p className="h-2.5 flex items-center text-[14px] leading-none tracking-[-0.408px] text-[#6B6A6A]">
                اختر المميزات الاضافية التي ترغب في اعطائها لهذا الحساب.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="shrink-0 cursor-pointer"
            >
              <img src="/icons/drawer-close.svg" width={32} height={32} alt="" />
            </button>
          </div>

          <div className="px-5 flex flex-col gap-5">
            <NumberField
              name="الاعلانات الاساسية"
              placeholder="اكتب عدد الاعلانات"
              value={adsCount}
              onChange={setAdsCount}
            />
            <NumberField
              name="الاعلانات المميزة"
              placeholder="اكتب عدد الاعلانات"
              value={featuredAdsCount}
              onChange={setFeaturedAdsCount}
            />
            <NumberField
              name="عدد الصور"
              placeholder="اكتب عدد الصور"
              value={photosCount}
              onChange={setPhotosCount}
            />
            <NumberField
              name="مدة نشر الإعلان"
              placeholder="30 يوم"
              value={durationDays}
              onChange={setDurationDays}
            />

            <div className="flex flex-col gap-3 w-full">
              <label className={label}>مدة المميزات</label>
              <button
                type="button"
                onClick={() => dateRef.current?.showPicker?.()}
                className={`${box} relative cursor-pointer`}
              >
                <span
                  className={`flex-1 text-right text-[14px] leading-[1.5] tracking-[-0.408px] ${shownDate ? 'text-[#111111]' : 'text-[#979797]'}`}
                >
                  {shownDate || 'اختر تاريخ انتهاء المميزات'}
                </span>
                <img src="/icons/field-calendar.svg" width={18} height={18} alt="" className="shrink-0" />
                <input
                  ref={dateRef}
                  type="date"
                  min={minDate}
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  aria-label="مدة المميزات"
                  tabIndex={-1}
                  className="absolute inset-0 opacity-0 pointer-events-none"
                />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <p className={`${label} text-[#1C1D1F]`}>ارسال اشعار للمستخدم عبر :</p>
              <div className="flex flex-col gap-1">
                {[
                  ['البريد الالكتروني.', notifyEmail, setNotifyEmail] as const,
                  ['داخل التطبيق.', notifyApp, setNotifyApp] as const,
                ].map(([text, on, set]) => (
                  <button
                    key={text}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => set(!on)}
                    className="flex items-center gap-2 py-1 w-fit cursor-pointer"
                  >
                    <Checkbox checked={on} />
                    <span className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#6B6A6A]">
                      {text}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p role="alert" className="text-[13px] font-medium text-[#9C1E28]">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-[#ECECEC] px-5 py-4 flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!isFormValid || submitting}
            className="flex-1 h-12 rounded-3xl border text-[14px] font-semibold tracking-[0.28px] text-white bg-primary border-primary hover:bg-primary-dark cursor-pointer disabled:bg-[#A6A6A6] disabled:border-[#A6A6A6] disabled:cursor-not-allowed"
          >
            {submitting ? 'جاري الإضافة...' : 'إضافة المزايا'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11.5 rounded-3xl border border-[#E2E8F0] bg-white text-[14px] font-semibold tracking-[0.28px] text-[#111111] hover:bg-[#F8FAFC] cursor-pointer"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  )
}
