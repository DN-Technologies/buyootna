'use client'

import { useCallback, useEffect, useState } from 'react'
/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import UpgradePackageDialog from './UpgradePackageDialog'
import { AdminUserWallet, fetchUserWallet } from '@/lib/admin-plans'
import { csvRow } from '@/lib/csv'

function exportHistoryCsv(wallet: AdminUserWallet) {
  const header = 'الباقة,رقم المعرف,الحالة,رصيد الاعلانات,التاريخ'
  const rows = wallet.history.map((item) =>
    csvRow([
      item.planName,
      item.displayId,
      item.status,
      item.adsRemaining,
      item.dateText,
    ]),
  )
  const csv = [header, ...rows].join('\n')
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'package-history.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export default function UserPackagesTabContent({
  userId,
  identityId,
  userRole,
}: {
  userId: string
  identityId?: string
  userRole?: string
}) {
  const [upgradeDialogOpen, setUpgradeDialogOpen] = useState(false)
  const [wallet, setWallet] = useState<AdminUserWallet | null>(null)
  const [loading, setLoading] = useState(true)

  const loadWallet = useCallback(async () => {
    try {
      setLoading(true)
      const data = await fetchUserWallet(userId, identityId)
      setWallet(data)
    } catch (err) {
      console.error('Failed to load user wallet:', err)
    } finally {
      setLoading(false)
    }
  }, [userId, identityId])

  useEffect(() => {
    loadWallet()
  }, [loadWallet])

  if (loading || !wallet) {
    return (
      <div className="w-full py-16 text-center text-[#6B6A6A] font-['Cairo']">
        جاري التحميل...
      </div>
    )
  }

  // D36: the free ad, then one card per tier (Figma 10700:253888's styles)
  const cards = [
    { label: 'اعلان مجاني', value: wallet.freeAdsRemaining, className: 'bg-[#E4F6E2]' },
    { label: 'اعلان عادي', value: wallet.balanceCounts.regular, className: 'bg-[#E2EBF6]' },
    { label: 'اعلان فضي', value: wallet.balanceCounts.silver, className: 'bg-[#EEF0F3]' },
    {
      label: 'اعلان ذهبي',
      value: wallet.balanceCounts.gold,
      className: 'bg-linear-to-l from-[#FACC15] to-[#FF8D28]',
    },
  ]

  return (
    <div className="flex flex-col gap-5 w-full font-['Cairo']" dir="rtl">
      {/* Figma 10700:253888: رصيد الاعلانات */}
      <section className="bg-white border border-[#ECECEC] rounded-lg flex flex-col gap-6 pb-6 w-full">
        <div className="border-b border-[#ECECEC] flex items-center justify-between px-5 py-3">
          <h3 className="text-[18px] font-bold leading-[1.5] tracking-[-0.408px] text-[#111111]">
            رصيد الاعلانات
          </h3>
          <button
            type="button"
            onClick={() => setUpgradeDialogOpen(true)}
            className="h-8 flex items-center gap-1.5 px-2 rounded-3xl cursor-pointer hover:bg-[#F1F5F9]"
          >
            <span className="h-2.5 flex items-center text-[14px] font-bold leading-none tracking-[-0.408px] text-primary">
              ترقية الباقة
            </span>
            <img src="/icons/plan-upgrade.svg" width={16} height={16} alt="" />
          </button>
        </div>

        <div className="flex items-stretch gap-2.5 px-5">
          {cards.map((c) => (
            <div key={c.label} className={`flex-1 min-w-0 rounded-lg px-4 py-3 ${c.className}`}>
              <div className="flex flex-col gap-3 py-1.5 text-right text-[#111111]">
                <p className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px]">
                  {c.label}
                </p>
                <p className="text-[16px] font-bold leading-none">{c.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-1.5 px-6">
          <img
            src="/icons/plan-free-check.svg"
            width={15}
            height={15}
            alt=""
          />
          <p className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#111111]">
            {wallet.freeAdsRemaining > 0 ? (
              <>
                الاعلان&nbsp;<b>المجاني</b>&nbsp;متاح.
              </>
            ) : (
              <>
                الاعلان&nbsp;<b>المجاني</b>&nbsp;مستخدم.
              </>
            )}
          </p>
        </div>
      </section>

      {/* Figma 10700:253888: سجل الباقات */}
      <section className="bg-white border border-[#ECECEC] rounded-lg flex flex-col gap-4 w-full">
        <div className="border-b border-[#ECECEC] flex items-center justify-between gap-1.5 px-5 py-3">
          <h3 className="text-[16px] font-bold leading-[1.5] tracking-[-0.408px] text-[#111111]">
            سجل الباقات
          </h3>
          <button
            type="button"
            onClick={() => exportHistoryCsv(wallet)}
            disabled={wallet.history.length === 0}
            className="h-8.5 flex items-center gap-2 px-3 rounded-xl border border-[#E2E8F0] bg-white cursor-pointer hover:bg-[#F8FAFC] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <img src="/icons/export-download.svg" width={16} height={16} alt="" />
            <span className="h-2.5 flex items-center text-[14px] font-bold leading-none tracking-[-0.408px] text-[#111111]">
              تصدير الكل
            </span>
          </button>
        </div>

        {wallet.history.length === 0 ? (
          <p className="text-[13px] text-[#6B6A6A] text-center pb-6">
            لا يوجد سجل باقات لهذا المستخدم.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-5 gap-y-3 px-5 pb-4">
            {wallet.history.map((item) => {
              const expired = item.status === 'EXPIRED'
              const total = Math.max(item.totalAds ?? item.adsRemaining, item.adsRemaining, 1)
              const used = Math.max(0, total - item.adsRemaining)
              // A finished bundle's bar is full (Figma's red «منتهية»)
              const percent = expired ? 100 : Math.round((used / total) * 100)
              return (
                <div key={item.id} className="bg-[#F8FAFC] rounded-lg p-4 flex flex-col gap-3">
                  <div className="flex items-end justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <img
                        src={expired ? '/icons/plan-dot-expired.svg' : '/icons/plan-dot-active.svg'}
                        width={6}
                        height={9}
                        alt=""
                        className="mt-0.5 shrink-0"
                      />
                      <div className="flex flex-col gap-2.5 text-right min-w-0">
                        <p className="h-2.5 flex items-center text-[14px] font-semibold leading-none tracking-[0.28px] text-[#111111]">
                          {item.planName}
                        </p>
                        <p className="text-[13px] font-medium leading-[1.2] text-[#6B6A6A]">
                          {item.dateText}
                        </p>
                      </div>
                    </div>
                    <p className="text-[14px] font-medium leading-[1.2] text-[#6B6A6A] whitespace-nowrap pb-px" dir="ltr">
                      {item.displayId}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5 pr-4">
                    <div
                      className="h-1 rounded-lg bg-[#F0F4F9] overflow-hidden"
                      role="progressbar"
                      aria-label="رصيد الاعلانات المستخدم"
                      aria-valuenow={used}
                      aria-valuemin={0}
                      aria-valuemax={total}
                    >
                      <div
                        className={`h-full rounded-lg ${
                          expired
                            ? 'bg-linear-to-r from-[#F9A6AA] to-[#E7000B] to-[76%]'
                            : 'bg-linear-to-r from-[#3170B3] to-[#15304D] to-[76%]'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[13px] leading-[1.2]">
                      <span className="font-medium text-[#6B6A6A]">رصيد الاعلانات</span>
                      {/* «20/5» as the frame: the total, then the ads used */}
                      <span className="font-semibold text-[#111111]" dir="ltr">
                        {total}/{used}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <UpgradePackageDialog
        open={upgradeDialogOpen}
        onClose={() => setUpgradeDialogOpen(false)}
        userId={userId}
        identityId={identityId}
        audience={userRole === 'OFFICE' ? 'OFFICE' : 'INDIVIDUAL'}
        onSuccess={loadWallet}
      />
    </div>
  )
}
