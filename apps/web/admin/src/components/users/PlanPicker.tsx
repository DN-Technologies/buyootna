'use client'

import type { AdminPlan } from '@/lib/admin-plans'
import { Checkbox, Radio } from './FigmaControls'

// Plan cards with their bundles, as Figma 9040:40703 (add user) and
// 5634:70898 (شراء باقة): the chosen plan opens its bundles, one bundle at
// a time (owner decision D15).

interface PlanPickerProps {
  plans: AdminPlan[]
  planId: string | null
  packageId: string | null
  onSelectPlan: (planId: string) => void
  onSelectPackage: (packageId: string | null) => void
  // The two frames differ here: add user prices in the brand colour and
  // names semibold; شراء باقة prices in grey and unchosen names medium;
  // تغيير الباقة (6105:73828) prices in grey and names 14px bold
  variant?: 'add' | 'buy' | 'change'
}

export function bundleLabel(adsCount: number) {
  return adsCount === 1 ? 'باقة 1 اعلان' : `باقة ${adsCount} اعلانات`
}

export default function PlanPicker({
  plans,
  planId,
  packageId,
  onSelectPlan,
  onSelectPackage,
  variant = 'add',
}: PlanPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      {plans.map((plan) => {
        const selected = plan.id === planId
        const packages = plan.packages ?? []
        const nameWeight =
          variant === 'change'
            ? 'text-[14px] font-bold'
            : variant === 'buy' && !selected
              ? 'text-[15px] font-medium'
              : 'text-[15px] font-semibold'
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
              onClick={() => onSelectPlan(plan.id)}
              className="flex items-center gap-2 w-full cursor-pointer"
              aria-pressed={selected}
            >
              <Radio checked={selected} />
              <span
                className={`flex-1 h-4 flex items-center ${nameWeight} leading-none text-[#111111] tracking-[-0.408px]`}
              >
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
                      onClick={() => onSelectPackage(ticked ? null : pkg.id)}
                      className="flex-1 flex items-start gap-2 cursor-pointer"
                      aria-pressed={ticked}
                    >
                      <Checkbox checked={ticked} />
                      <span className="flex flex-col gap-2 items-start text-right whitespace-nowrap">
                        <span className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px]">
                          {bundleLabel(pkg.adsCount)}
                        </span>
                        <span
                          className={`text-[16px] font-bold leading-[1.2] ${
                            variant === 'add' ? 'text-primary' : 'text-[#474747]'
                          }`}
                        >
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
  )
}
