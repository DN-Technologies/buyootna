'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { useCallback, useEffect, useState } from 'react'
import { AdminPlan, changeUserPlan, fetchPlans } from '@/lib/admin-plans'

export interface UpgradePackageDialogProps {
  open: boolean
  onClose: () => void
  userId: string
  identityId?: string
  // An office's own plans; everyone else's otherwise
  audience?: 'INDIVIDUAL' | 'OFFICE'
  onSuccess?: () => void
}

function headerStyle(plan: AdminPlan): { className: string; style?: React.CSSProperties } {
  const slug = plan.slug.toLowerCase()
  if (slug.includes('gold')) {
    return {
      className: 'text-white',
      style: { backgroundImage: 'linear-gradient(135deg, #FACC15 0%, #FF8D28 73%)' },
    }
  }
  if (slug.includes('silver')) return { className: 'bg-[#EEF0F3] text-[#111111]' }
  return { className: 'bg-[#F8FAFC] text-[#111111]' }
}

// «مميزات الباقة», in the frame's order
function features(plan: AdminPlan): string[] {
  const list = [
    plan.featuredDays > 0 ? 'تمييز الاعلانات.' : null,
    `حتى ${plan.maxImagesPerAd} صورة للعقار.`,
    `مدة النشر ${plan.durationDays} يوم.`,
    plan.prioritySearch ? 'ظهور في أعلى نتائج البحث.' : null,
    ...plan.features,
  ].filter((f): f is string => !!f)
  return [...new Set(list)]
}

function packageLabel(ads: number): string {
  return ads === 1 ? 'باقة 1 اعلان' : `باقة ${ads} اعلانات`
}

function errorText(err: unknown): string {
  const msg = (err as { response?: { data?: { message?: unknown } } })?.response
    ?.data?.message
  if (Array.isArray(msg)) return msg.join('، ')
  if (typeof msg === 'string' && msg) return msg
  return 'تعذر شراء الباقة، حاول مرة أخرى.'
}

/**
 * «ترقية الباقة» (Figma 5771:124050): each plan's card with its features and
 * «خيارات الشراء» (the bundles it's sold in); «شراء الباقة» gives the
 * persona the plan with the ticked bundle's ads, as the «شراء باقة» drawer.
 */
export default function UpgradePackageDialog({
  open,
  onClose,
  userId,
  identityId,
  audience = 'INDIVIDUAL',
  onSuccess,
}: UpgradePackageDialogProps) {
  const [plans, setPlans] = useState<AdminPlan[]>([])
  const [loading, setLoading] = useState(false)
  const [picked, setPicked] = useState<Record<string, string>>({})
  const [buying, setBuying] = useState<string | null>(null)
  const [error, setError] = useState<{ planId: string; text: string } | null>(null)

  const loadPlans = useCallback(async () => {
    try {
      setLoading(true)
      const rows = await fetchPlans()
      setPlans(
        rows
          .filter((p) => p.isActive && (p.audience ?? 'INDIVIDUAL') === audience)
          .sort((a, b) => a.sortOrder - b.sortOrder),
      )
    } catch (err) {
      console.error('Failed to load plans:', err)
    } finally {
      setLoading(false)
    }
  }, [audience])

  useEffect(() => {
    if (open) {
      setPicked({})
      setError(null)
      loadPlans()
    }
  }, [open, loadPlans])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (open) document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  async function handlePurchase(plan: AdminPlan) {
    const pkg = plan.packages?.find((k) => k.id === picked[plan.id])
    if (plan.packages?.length && !pkg) return
    setBuying(plan.id)
    setError(null)
    try {
      await changeUserPlan(userId, {
        planId: plan.id,
        adsRemaining: pkg?.adsCount,
        identityId,
      })
      onSuccess?.()
      onClose()
    } catch (err) {
      setError({ planId: plan.id, text: errorText(err) })
    } finally {
      setBuying(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 font-['Cairo'] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-package-title"
        className="relative bg-white rounded-2xl max-w-full max-h-[90vh] overflow-auto p-12 flex flex-col items-center gap-5 z-10"
        dir="rtl"
      >
        <h2
          id="upgrade-package-title"
          className="text-[22px] font-bold leading-[25.3px] text-[#1A1D27]"
        >
          باقات الإعلانات المتاحة
        </h2>

        {loading ? (
          <p className="text-[14px] text-[#6B6A6A] py-8">جاري تحميل الباقات...</p>
        ) : plans.length === 0 ? (
          <p className="text-[14px] text-[#6B6A6A] py-8">لا توجد باقات متاحة.</p>
        ) : (
          <div className="flex items-stretch gap-3.75">
            {plans.map((plan) => {
              const head = headerStyle(plan)
              const needsPackage = !!plan.packages?.length
              const ready = !needsPackage || !!picked[plan.id]
              return (
                // Figma 5771:124053 / 124104
                <div
                  key={plan.id}
                  className="w-[382px] shrink-0 bg-white rounded-[15px] overflow-hidden flex flex-col shadow-[0_2px_2px_rgba(33,37,41,0.06),0_0_1px_rgba(33,37,41,0.08)]"
                >
                  <div className={`px-5 py-6 ${head.className}`} style={head.style}>
                    <p className="text-[22px] font-bold leading-[33.75px] text-right">
                      الباقة {plan.name}
                    </p>
                  </div>
                  <div className="flex-1 flex flex-col justify-between gap-5 p-4">
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-col gap-3">
                        <p className="text-[15px] font-bold leading-[22.5px] text-[#111111]">
                          مميزات الباقة
                        </p>
                        <ul className="flex flex-col gap-3">
                          {features(plan).map((f) => (
                            <li key={f} className="flex items-center gap-2">
                              <img src="/icons/plan-feature-check.svg" width={13.125} height={13.125} alt="" />
                              <span className="text-[14px] font-medium leading-[15px] text-[#6B6A6A]">
                                {f}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {needsPackage && (
                        <div className="flex flex-col gap-3">
                          <p className="text-[15px] font-bold leading-[22.5px] text-[#111111]">
                            خيارات الشراء
                          </p>
                          <div
                            role="radiogroup"
                            aria-label={`خيارات شراء الباقة ${plan.name}`}
                            className="grid grid-cols-2 gap-3"
                          >
                            {plan.packages!.map((pkg) => {
                              const on = picked[plan.id] === pkg.id
                              return (
                                <button
                                  key={pkg.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={on}
                                  onClick={() => setPicked((p) => ({ ...p, [plan.id]: pkg.id }))}
                                  className={`flex items-start gap-2 p-4 rounded-lg text-right cursor-pointer border ${
                                    on ? 'bg-white border-primary' : 'bg-[#F5F7F9] border-transparent'
                                  }`}
                                >
                                  <img
                                    src={on ? '/icons/radio-on.svg' : '/icons/radio-off.svg'}
                                    width={16}
                                    height={16}
                                    alt=""
                                    className="shrink-0"
                                  />
                                  <span className="flex flex-col gap-2.75">
                                    <span className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#111111]">
                                      {packageLabel(pkg.adsCount)}
                                    </span>
                                    <span className="text-[16px] font-bold leading-[1.2] text-primary whitespace-nowrap">
                                      {pkg.price} د.ك
                                    </span>
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      {error?.planId === plan.id && (
                        <p role="alert" className="text-[13px] font-medium text-[#9C1E28] text-right">
                          {error.text}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => handlePurchase(plan)}
                        disabled={!ready || buying !== null}
                        className="w-full h-13 rounded-[20px] bg-primary text-white text-[14px] font-bold tracking-[-0.408px] cursor-pointer hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {buying === plan.id ? 'جاري الشراء...' : 'شراء الباقة'}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
