'use client'

import { useState } from 'react'
import { MessageSquareText } from 'lucide-react'

import {
  AdminCompanyPlan,
  updateCompanySmsAllowance,
} from '@/lib/admin-plans'

interface Props {
  plans: AdminCompanyPlan[]
  onSaved: (plan: AdminCompanyPlan) => void
}

/**
 * The company plans, each with its «رسائل الفواتير النصية» allowance: how
 * many invoices a company can send by SMS per subscription period (Buyootna
 * pays Twilio). Saving is audit-logged by the API.
 */
export default function CompanyPlansSms({ plans, onSaved }: Props) {
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const save = async (plan: AdminCompanyPlan) => {
    const value = Number(drafts[plan.id])
    if (!Number.isInteger(value) || value < 0 || value > 10000) {
      setError('أدخل عدداً صحيحاً بين 0 و 10000')
      return
    }
    setSaving(plan.id)
    setError(null)
    try {
      onSaved(await updateCompanySmsAllowance(plan.id, value))
      setDrafts((d) => {
        const next = { ...d }
        delete next[plan.id]
        return next
      })
    } catch {
      setError('تعذر حفظ عدد الرسائل')
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {plans.map((plan) => {
          const draft = drafts[plan.id]
          const value = draft ?? String(plan.smsInvoiceAllowance)
          const changed = draft !== undefined && draft !== String(plan.smsInvoiceAllowance)
          return (
            <div
              key={plan.id}
              data-testid={`company-plan-${plan.slug}`}
              className="flex flex-col gap-4 rounded-2xl border border-[#ECECEC] bg-white p-6 text-right shadow-xs"
            >
              <div className="flex flex-col gap-1">
                <span className="text-[28px] leading-tight font-bold text-[#111111]">
                  {plan.price} د.ك
                </span>
                <span className="text-[14px] font-bold text-[#6B6A6A]">
                  {plan.name} · {plan.durationMonths} شهور
                  {!plan.isActive && (
                    <span className="ms-2 rounded-md bg-[#FFFBEB] px-2 py-0.5 text-[11px] text-[#B45309]">
                      مخفية
                    </span>
                  )}
                </span>
              </div>
              <label className="flex flex-col gap-2">
                <span className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
                  <MessageSquareText className="size-4 text-primary" />
                  رسائل الفواتير النصية في الفترة
                </span>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  inputMode="numeric"
                  value={value}
                  onChange={(e) => setDrafts((d) => ({ ...d, [plan.id]: e.target.value }))}
                  className="h-10 rounded-xl border border-[#ECECEC] px-3 text-[14px] outline-none focus:border-primary"
                />
                <span className="text-[12px] text-[#6B6A6A]">
                  لا ترحّل الرسائل المتبقية للفترة التالية، والتجربة المجانية بلا رسائل.
                </span>
              </label>
              <button
                type="button"
                disabled={!changed || saving === plan.id}
                onClick={() => void save(plan)}
                className="h-10 rounded-xl bg-primary text-[13px] font-bold text-white transition-colors disabled:opacity-40"
              >
                {saving === plan.id ? 'جارٍ الحفظ…' : 'حفظ'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
