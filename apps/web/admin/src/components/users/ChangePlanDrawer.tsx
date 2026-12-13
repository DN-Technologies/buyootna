'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { ChangePlanDrawerProps, PlanTiming } from './change-plan/types'
import UserInfoCard from './change-plan/UserInfoCard'
import PlanSelectionSection from './change-plan/PlanSelectionSection'
import TimingOptionsSection from './change-plan/TimingOptionsSection'
import NotificationChannelsSection from './change-plan/NotificationChannelsSection'
import DrawerFooter from './change-plan/DrawerFooter'
import { AdminPlan, changeUserPlan, fetchPlans } from '@/lib/admin-plans'

export type { ChangePlanDrawerProps }

export default function ChangePlanDrawer({
  open,
  onClose,
  onSuccess,
  user,
  userId,
  identityId,
  userName,
  userEmail,
  accountType = 'فرد',
  currentPlanLabel,
  title = 'شراء باقة',
}: ChangePlanDrawerProps) {
  const resolvedUserId = user?.id || userId

  const [plans, setPlans] = useState<AdminPlan[]>([])
  const [plansLoading, setPlansLoading] = useState(false)
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(
    null,
  )
  const [timing, setTiming] = useState<PlanTiming>('immediate')
  const [notifyEmail, setNotifyEmail] = useState(false)
  const [notifyApp, setNotifyApp] = useState(false)
  const [loading, setLoading] = useState(false)

  const loadPlans = useCallback(async () => {
    try {
      setPlansLoading(true)
      const rows = await fetchPlans()
      setPlans(rows)
    } catch (err) {
      console.error('Failed to load plans:', err)
    } finally {
      setPlansLoading(false)
    }
  }, [])

  // Reset form when drawer opens or user changes
  useEffect(() => {
    if (open) {
      setSelectedPlanId(null)
      setSelectedPackageId(null)
      setTiming('immediate')
      setNotifyEmail(false)
      setNotifyApp(false)
      setLoading(false)
      loadPlans()
    }
  }, [open, user, loadPlans])

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    if (open) {
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  // Dynamic user data resolution
  const resolvedName = user?.name || userName || '—'
  const resolvedEmail = user?.email || userEmail || '—'
  const resolvedAccountType = user?.accountType || accountType
  const resolvedCurrentPlan =
    user?.subscriptionPlan &&
    user.subscriptionPlan !== '—' &&
    user.subscriptionPlan !== 'ـــــــ'
      ? user.subscriptionPlan
      : currentPlanLabel

  const hasCurrentPlan =
    !!resolvedCurrentPlan &&
    resolvedCurrentPlan !== '—' &&
    resolvedCurrentPlan !== 'ـــــــ'

  const chosenPlan = plans.find((p) => p.id === selectedPlanId)
  const chosenPackage = chosenPlan?.packages?.find(
    (k) => k.id === selectedPackageId,
  )
  // A plan sold in bundles needs one ticked (D15: one at a time)
  const isFormValid =
    !!selectedPlanId &&
    !!resolvedUserId &&
    (!chosenPlan?.packages?.length || !!chosenPackage)

  const selectPlan = (id: string) => {
    if (id === selectedPlanId) return
    setSelectedPlanId(id)
    setSelectedPackageId(null)
  }

  const handleSubmit = async () => {
    if (!isFormValid || loading || !resolvedUserId || !selectedPlanId) return
    setLoading(true)

    try {
      await changeUserPlan(resolvedUserId, {
        planId: selectedPlanId,
        // The bundle's ads; the timing, the notices and the D1 payment
        // choice are taken by the API in phase 2
        adsRemaining: chosenPackage?.adsCount,
        identityId,
      })
      onSuccess?.(resolvedUserId, chosenPlan?.name || 'الباقة الجديدة')
      onClose()
    } catch (err) {
      console.error('Failed to change plan:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start font-['Cairo']"
      dir="rtl"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Container (500px wide, matching Figma nodes 5634:71036, 5634:70967, 5634:70898; details page 6105:74004, 6105:73916, 6105:73828) */}
      <div className="relative w-full max-w-125 h-full bg-white z-10 flex flex-col text-right overflow-hidden animate-in slide-in-from-right duration-300"
        role="dialog"
        aria-modal="true"
        aria-label={title}>
        <div className="flex-1 overflow-y-auto flex flex-col gap-6 pb-6">
          <div className="flex flex-col gap-4">
            {/* Drawer title 2413:70227 */}
            <div className="border-b border-[#ECECEC] p-5 flex items-start gap-1.5">
              <div className="flex-1 flex flex-col gap-1">
                <h2 className="text-[16px] font-bold leading-7.5 text-[#111111]">
                  {title}
                </h2>
                <p className="h-2.5 flex items-center text-[14px] font-normal leading-none text-[#6B6A6A] tracking-[-0.408px]">
                  اختر الباقة الجديدة لهذا الحساب. سيتم تطبيق التغييرات فور حفظ
                  العملية
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="shrink-0 cursor-pointer"
                aria-label="إغلاق"
              >
                <img src="/icons/drawer-close.svg" width={32} height={32} alt="" />
              </button>
            </div>

            <div className="px-5 flex flex-col gap-6">
              <UserInfoCard
                name={resolvedName}
                email={resolvedEmail}
                accountType={resolvedAccountType}
                currentPlan={resolvedCurrentPlan}
                hasCurrentPlan={hasCurrentPlan}
              />

              <PlanSelectionSection
                plans={plans}
                loading={plansLoading}
                selectedPlanId={selectedPlanId}
                selectedPackageId={selectedPackageId}
                onSelectPlan={selectPlan}
                onSelectPackage={setSelectedPackageId}
                change={title === 'تغيير الباقة'}
              />

              <TimingOptionsSection
                timing={timing}
                onTimingChange={setTiming}
                mediumTitle={title === 'تغيير الباقة'}
              />
            </div>
          </div>

          <NotificationChannelsSection
            notifyEmail={notifyEmail}
            notifyApp={notifyApp}
            onToggleEmail={() => setNotifyEmail((prev) => !prev)}
            onToggleApp={() => setNotifyApp((prev) => !prev)}
          />
        </div>

        {/* Footer Actions */}
        <DrawerFooter
          onClose={onClose}
          onSubmit={handleSubmit}
          isFormValid={isFormValid}
          loading={loading}
        />
      </div>
    </div>
  )
}
