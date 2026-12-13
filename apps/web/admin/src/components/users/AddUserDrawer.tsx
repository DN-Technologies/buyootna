'use client'

import { useState, useEffect } from 'react'
import { Eye, Loader2 } from 'lucide-react'
import { createAdminIndividual } from '@/lib/admin-users'
import { AdminPlan, fetchPlans } from '@/lib/admin-plans'

// Figma 5634:69872 (empty) and 9040:40703 (filled). Owner decisions in
// docs/admin/individual-screens.md: D14 «طريقة تطبيق الباقة» as the design,
// tied to the D1 payment flow; D15 one bundle at a time; D16 email, phone
// and both passwords required. The bundle, the apply mode and the email
// notice are not sent yet: the API takes them in phase 2.

export type ApplyMode = 'type_only' | 'with_balance'

export interface AddUserDrawerProps {
  open: boolean
  onClose: () => void
  // notified: the admin ticked «ارسال اشعار ...»
  onSuccess: (notified: boolean) => void
}

const MIN_PASSWORD = 6

function Radio({ checked }: { checked: boolean }) {
  return (
    <img
      src={checked ? '/icons/radio-on.svg' : '/icons/radio-off.svg'}
      width={16}
      height={16}
      alt=""
      className="shrink-0"
    />
  )
}

function Checkbox({ checked }: { checked: boolean }) {
  return (
    <img
      src={checked ? '/icons/checkbox-sm-on.svg' : '/icons/checkbox-sm-off.svg'}
      width={16}
      height={16}
      alt=""
      className="shrink-0"
    />
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="h-2.5 flex items-center text-[15px] font-bold leading-none text-[#111111] tracking-[-0.408px]">
      {children}
    </h3>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder: string
  type?: 'email' | 'tel' | 'password'
  hint?: string | null
}

function Field({ label, value, onChange, placeholder, type, hint }: FieldProps) {
  const [shown, setShown] = useState(false)
  const isPassword = type === 'password'
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex flex-col gap-3">
        <span className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px]">
          {label}
          <span className="text-[#D12121]">*</span>
        </span>
        <span className="flex items-center gap-2 h-11.5 px-3 bg-white border border-[#ECECEC] rounded-lg focus-within:border-primary transition-colors">
          <input
            type={isPassword && !shown ? 'password' : isPassword ? 'text' : type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            dir={isPassword ? undefined : 'ltr'}
            className="flex-1 min-w-0 bg-transparent text-[14px] text-right text-[#111111] tracking-[-0.408px] placeholder:text-[#979797] focus:outline-none"
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShown(!shown)}
              className="shrink-0 cursor-pointer"
              aria-label={shown ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
            >
              {shown ? (
                <Eye className="w-4.5 h-4.5 text-[#111111]" />
              ) : (
                <img src="/icons/input-eye-off.svg" width={18} height={18} alt="" />
              )}
            </button>
          )}
        </span>
      </label>
      {hint && (
        <p className="text-[10px] font-medium text-[#9C1E28] text-right">{hint}</p>
      )}
    </div>
  )
}

export default function AddUserDrawer({
  open,
  onClose,
  onSuccess,
}: AddUserDrawerProps) {
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [plans, setPlans] = useState<AdminPlan[]>([])
  const [planId, setPlanId] = useState<string | null>(null)
  const [packageId, setPackageId] = useState<string | null>(null)
  const [applyMode, setApplyMode] = useState<ApplyMode>('type_only')
  const [notify, setNotify] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    fetchPlans()
      .then(setPlans)
      .catch(() => setPlans([]))
  }, [open])

  if (!open) return null

  const resetForm = () => {
    setEmail('')
    setPhone('')
    setPassword('')
    setConfirmPassword('')
    setPlanId(null)
    setPackageId(null)
    setApplyMode('type_only')
    setNotify(false)
    setError(null)
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const passwordHint =
    password && password.length < MIN_PASSWORD
      ? `يجب ألا تقل كلمة المرور عن ${MIN_PASSWORD} أحرف`
      : null
  const confirmHint =
    confirmPassword && password !== confirmPassword
      ? 'كلمة المرور وتأكيد كلمة المرور غير متطابقتين'
      : null
  const canSubmit =
    !!email.trim() &&
    !!phone.trim() &&
    password.length >= MIN_PASSWORD &&
    password === confirmPassword &&
    !loading

  const selectPlan = (id: string) => {
    if (id === planId) return
    setPlanId(id)
    setPackageId(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    setError(null)
    try {
      setLoading(true)
      await createAdminIndividual({
        name: email.trim().split('@')[0] || phone.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        planId: planId || undefined,
      })
      const notified = notify
      handleClose()
      onSuccess(notified)
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'حدث خطأ أثناء إضافة المستخدم'
      setError(Array.isArray(msg) ? msg.join('، ') : msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 font-['Cairo'] flex justify-start">
      <div className="absolute inset-0 bg-black/40" onClick={handleClose} />

      <div
        className="relative bg-white w-full max-w-125 h-full z-10 flex flex-col text-right animate-in slide-in-from-right duration-200"
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-user-title"
        data-node-id="5634:69872"
      >
        <form
          id="add-user-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto flex flex-col gap-5 pb-5"
        >
          {/* Drawer title 2575:134453 */}
          <div className="border-b border-[#ECECEC] p-5 flex items-start gap-1.5">
            <div className="flex-1 flex flex-col gap-1">
              <h2
                id="add-user-title"
                className="text-[16px] font-bold leading-7.5 text-[#111111]"
              >
                إضافة مستخدم جديد
              </h2>
              <p className="h-2.5 flex items-center text-[14px] font-normal leading-none text-[#6B6A6A] tracking-[-0.408px]">
                أدخل البيانات الأساسية، ثم يستكمل المستخدم بياناته بعد تسجيل
                الدخول.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="shrink-0 cursor-pointer"
              aria-label="إغلاق"
            >
              <img src="/icons/drawer-close.svg" width={32} height={32} alt="" />
            </button>
          </div>

          <div className="px-5 flex flex-col gap-8">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-3.5 py-2.5 rounded-lg">
                {error}
              </div>
            )}

            <section className="flex flex-col gap-5">
              <SectionTitle>بيانات المستخدم</SectionTitle>
              <div className="flex flex-col gap-4">
                <Field
                  label="البريد الالكتروني"
                  type="email"
                  value={email}
                  onChange={setEmail}
                  placeholder="alisalem@gmail.com"
                />
                <Field
                  label="رقم الهاتف"
                  type="tel"
                  value={phone}
                  onChange={setPhone}
                  placeholder="01282388770"
                />
                <Field
                  label="كلمة المرور"
                  type="password"
                  value={password}
                  onChange={setPassword}
                  placeholder="**************"
                  hint={passwordHint}
                />
                <Field
                  label="تأكيد كلمة المرور"
                  type="password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  placeholder="**************"
                  hint={confirmHint}
                />
              </div>
            </section>

            {plans.length > 0 && (
              <section className="flex flex-col gap-4">
                <SectionTitle>الباقة</SectionTitle>
                <div className="flex flex-col gap-2">
                  {plans.map((plan) => {
                    const selected = plan.id === planId
                    const packages = plan.packages ?? []
                    return (
                      <div
                        key={plan.id}
                        className={`rounded-lg border px-3 py-2.75 flex flex-col gap-4 ${
                          selected
                            ? 'bg-[#F9FAFE] border-primary'
                            : 'bg-white border-[#ECECEC]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => selectPlan(plan.id)}
                          className="flex items-center gap-2 w-full cursor-pointer"
                          aria-pressed={selected}
                        >
                          <Radio checked={selected} />
                          <span className="flex-1 h-4 flex items-center text-[15px] font-semibold leading-none text-[#111111] tracking-[-0.408px]">
                            الباقة {plan.name}
                          </span>
                        </button>
                        {selected && packages.length > 0 && (
                          <div className="flex items-center gap-3 px-5.5">
                            {packages.map((pkg) => {
                              const ticked = pkg.id === packageId
                              return (
                                <button
                                  key={pkg.id}
                                  type="button"
                                  onClick={() =>
                                    setPackageId(ticked ? null : pkg.id)
                                  }
                                  className="flex-1 flex items-start gap-2 cursor-pointer"
                                  aria-pressed={ticked}
                                >
                                  <Checkbox checked={ticked} />
                                  <span className="flex flex-col gap-2 items-start text-right whitespace-nowrap">
                                    <span className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px]">
                                      {pkg.adsCount === 1
                                        ? 'باقة 1 اعلان'
                                        : `باقة ${pkg.adsCount} اعلانات`}
                                    </span>
                                    <span className="text-[16px] font-bold leading-[1.2] text-primary">
                                      {pkg.price} د.ك
                                    </span>
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {planId && (
              <section className="flex flex-col gap-4">
                <SectionTitle>طريقة تطبيق الباقة</SectionTitle>
                <div className="flex flex-col gap-2.5">
                  {(
                    [
                      [
                        'type_only',
                        'تغيير نوع الباقة فقط',
                        'سيتم تغيير نوع الباقة دون إضافة رصيد جديد.',
                      ],
                      [
                        'with_balance',
                        'تغيير الباقة مع إضافة رصيدها',
                        'سيتم إضافة رصيد الباقة الجديدة إلى الرصيد الحالي للمستخدم.',
                      ],
                    ] as const
                  ).map(([mode, title, desc]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setApplyMode(mode)}
                      className={`rounded-lg border px-3 py-3 flex items-start gap-2 text-right cursor-pointer ${
                        applyMode === mode ? 'border-primary' : 'border-[#ECECEC]'
                      }`}
                      aria-pressed={applyMode === mode}
                    >
                      <span className="flex">
                        <Radio checked={applyMode === mode} />
                      </span>
                      <span className="flex-1 flex flex-col gap-3.5 leading-none">
                        <span className="h-2.5 flex items-center text-[15px] font-semibold text-[#111111] tracking-[0.3px]">
                          {title}
                        </span>
                        <span className="h-2.5 flex items-center text-[14px] font-normal text-[#6B6A6A] tracking-[-0.408px]">
                          {desc}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* 5634:69911 */}
          <button
            type="button"
            onClick={() => setNotify(!notify)}
            className="flex items-center gap-2 px-5 py-1 cursor-pointer"
            aria-pressed={notify}
          >
            <Checkbox checked={notify} />
            <span className="text-[14px] font-medium leading-normal text-[#1C1D1F] tracking-[-0.408px]">
              ارسال اشعار للمستخدم عبر البريد الالكتروني بتفاصيل التسجيل.
            </span>
          </button>
        </form>

        {/* Footer 5634:69873 */}
        <div className="shrink-0 border-t border-[#ECECEC] bg-[#FEFEFE] px-5 py-4 flex items-center gap-3">
          <button
            type="submit"
            form="add-user-form"
            disabled={!canSubmit}
            className="flex-1 h-12 rounded-3xl px-5 flex items-center justify-center gap-2 text-[14px] font-semibold text-white tracking-[0.28px] bg-primary border border-primary hover:bg-[#1E4268] disabled:bg-[#A6A6A6] disabled:border-[#A6A6A6] disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? 'جاري الإضافة...' : 'اضافة المستخدم'}
          </button>
          <button
            type="button"
            onClick={handleClose}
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
