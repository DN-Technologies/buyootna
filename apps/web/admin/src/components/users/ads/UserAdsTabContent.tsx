'use client'

import { useEffect, useMemo, useState } from 'react'
/* eslint-disable @next/next/no-img-element -- local SVG icon from Figma */
import UserAdsCreditCard from './UserAdsCreditCard'
import UserAdCard from './UserAdCard'
import AdDetailSheet from './AdDetailSheet'
import type { AdminUserProperty } from '@/lib/admin-users'
import { AdminUserWallet, fetchUserWallet } from '@/lib/admin-plans'

type AdsFilter = 'all' | 'active' | 'featured' | 'hidden' | 'deleted'

export default function UserAdsTabContent({
  properties,
  userId,
  identityId,
  onRefresh,
}: {
  properties: AdminUserProperty[]
  userId: string
  // The page's selected persona: its own free ad and credits
  identityId?: string
  onRefresh?: () => void
}) {
  const [filter, setFilter] = useState<AdsFilter>('all')
  const [selectedProperty, setSelectedProperty] =
    useState<AdminUserProperty | null>(null)
  const [wallet, setWallet] = useState<AdminUserWallet | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchUserWallet(userId, identityId)
      .then((data) => {
        if (!cancelled) setWallet(data)
      })
      .catch((err) => console.error('Failed to load wallet:', err))
    return () => {
      cancelled = true
    }
  }, [userId, identityId])

  const activeCount = properties.filter(
    (p) => p.status === 'ACTIVE' && !p.isHidden,
  ).length
  const featuredCount = properties.filter((p) => p.isFeatured).length
  // Hidden by the admin or the owner («اخفاء»)
  const hiddenCount = properties.filter((p) => p.isHidden).length

  // D27 / D34: ads an admin deleted, listed only under «محذوف»
  const isDeleted = (p: AdminUserProperty) => p.status === 'DELETED'
  const deletedCount = properties.filter(isDeleted).length
  const current = properties.filter((p) => !isDeleted(p))

  // Figma 5634:106676, plus «مخفية» (D27)
  const tabs: { id: AdsFilter; label: string; count: number }[] = [
    { id: 'all', label: 'الكل', count: current.length },
    { id: 'active', label: 'نشطة', count: activeCount },
    { id: 'featured', label: 'مميزة', count: featuredCount },
    { id: 'hidden', label: 'مخفية', count: hiddenCount },
    { id: 'deleted', label: 'محذوف', count: deletedCount },
  ]

  const filtered = useMemo(() => {
    if (filter === 'active') {
      return properties.filter((p) => p.status === 'ACTIVE' && !p.isHidden)
    }
    if (filter === 'featured') {
      return properties.filter((p) => p.isFeatured)
    }
    if (filter === 'hidden') {
      return properties.filter((p) => p.isHidden)
    }
    if (filter === 'deleted') {
      return properties.filter(isDeleted)
    }
    return current
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [properties, filter])

  return (
    <div className="flex flex-col gap-5 w-full font-['Cairo']" dir="rtl">
      <UserAdsCreditCard
        isFreeUsed={wallet ? wallet.freeAdsRemaining === 0 : false}
        basicLeft={
          wallet && wallet.slots.length > 0
            ? wallet.slots.reduce((sum, s) => sum + s.adsRemaining, 0)
            : wallet
              ? 0
              : null
        }
      />

      <div className="flex flex-col gap-4 w-full">
        <div
          role="tablist"
          className="bg-white border border-[#ECECEC] rounded-lg flex items-center gap-2.5 w-full overflow-x-auto"
        >
          {tabs.map((tab, idx) => {
            const isActive = tab.id === filter
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilter(tab.id)}
                className={`h-8.5 flex items-center justify-center px-3 text-[16px] leading-[1.2] tracking-[-0.408px] whitespace-nowrap cursor-pointer transition-colors ${
                  isActive
                    ? `bg-primary text-white font-bold ${idx === 0 ? 'rounded-r-lg' : 'rounded-lg'}`
                    : 'text-[#6B6A6A] font-normal hover:text-[#111111]'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            )
          })}
        </div>

        {filtered.length === 0 ? (
          // Figma 5634:111211
          <div className="flex flex-col gap-3 items-center text-center w-full mt-8 pb-8">
            <img src="/icons/empty-ads.svg" width={112} height={77} alt="" />
            <div className="flex flex-col gap-2 items-center w-full">
              <h3 className="text-[16px] font-bold leading-normal text-[#111111]">
                لا توجد إعلانات لهذا المستخدم
              </h3>
              <p className="h-2.5 flex items-center text-[14px] font-semibold leading-none tracking-[0.28px] text-[#6B6A6A]">
                لا توجد عقارات حاليا، سوف تظهر العقارات والاعلانات هنا فور
                اضافتها من المستخدم.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-5 gap-y-5 w-full">
            {filtered.map((property) => (
              <UserAdCard
                key={property.id}
                property={property}
                onViewDetails={setSelectedProperty}
                onRefresh={onRefresh}
              />
            ))}
          </div>
        )}
      </div>

      {selectedProperty && (
        <AdDetailSheet
          property={selectedProperty}
          onClose={() => setSelectedProperty(null)}
          onRefresh={onRefresh}
        />
      )}
    </div>
  )
}
