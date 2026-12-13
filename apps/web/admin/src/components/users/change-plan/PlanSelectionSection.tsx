'use client'

import React from 'react'
import type { AdminPlan } from '@/lib/admin-plans'
import PlanPicker from '../PlanPicker'
import SectionTitle from './SectionTitle'

interface PlanSelectionSectionProps {
  plans: AdminPlan[]
  loading: boolean
  selectedPlanId: string | null
  selectedPackageId: string | null
  onSelectPlan: (planId: string) => void
  onSelectPackage: (packageId: string | null) => void
  // The details page's تغيير الباقة frames (6105:73828)
  change?: boolean
}

export default function PlanSelectionSection({
  plans,
  loading,
  selectedPlanId,
  selectedPackageId,
  onSelectPlan,
  onSelectPackage,
  change = false,
}: PlanSelectionSectionProps) {
  return (
    <section className={`flex flex-col ${change ? 'gap-3' : 'gap-3.5'} w-full`}>
      <SectionTitle medium={change}>الباقة الجديدة</SectionTitle>
      {loading ? (
        <p className="text-[13px] text-[#6B6A6A] text-right">
          جاري تحميل الباقات...
        </p>
      ) : (
        <PlanPicker
          plans={plans}
          planId={selectedPlanId}
          packageId={selectedPackageId}
          onSelectPlan={onSelectPlan}
          onSelectPackage={onSelectPackage}
          variant={change ? 'change' : 'buy'}
        />
      )}
    </section>
  )
}
