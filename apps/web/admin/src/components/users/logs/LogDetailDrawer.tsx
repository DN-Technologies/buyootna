'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icon from Figma */
import { useEffect, useState } from 'react'
import type { AdminLogRow } from '@/lib/admin-logs'
import type { AdminUserProperty } from '@/lib/admin-users'
import { LOG_ACTION_LABEL, logReference, logTime } from '@/lib/log-labels'
import { getAdLabel } from '@/lib/property-labels'
import AdDetailInfo from '@/components/users/ads/AdDetailInfo'
import ConfirmActionDialog from '@/components/users/ads/ConfirmActionDialog'
import { runAdAction } from '@/components/users/ads/runAdAction'

export interface LogDetailDrawerProps {
  open: boolean
  onClose: () => void
  log: AdminLogRow | null
  // The account's ads (deleted ones as kept, D34), to show the one the
  // entry is about
  properties?: AdminUserProperty[]
  onRefresh?: () => void
}

// «نوع العملية»: the verb, as the frames («حذف», «اخفاء»)
const KIND: Partial<Record<AdminLogRow['action'], string>> = {
  PROPERTY_DELETED: 'حذف',
  PROPERTY_HIDDEN: 'اخفاء',
  PROPERTY_UNHIDDEN: 'إظهار',
  PROPERTY_REPUBLISHED: 'اعادة نشر',
  PROPERTY_FEATURED: 'تمييز',
}

const STATUS_LABEL: Record<string, string> = {
  active: 'نشط',
  blocked: 'محظور',
  suspended: 'موقوف',
}

function Field({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`${wide ? 'w-full' : 'flex-1'} flex flex-col gap-2.5 min-w-0 text-right`}>
      <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none tracking-[0.26px] text-[#6B6A6A]">
        {label}
      </p>
      <p className="text-[14px] leading-[1.5] tracking-[-0.408px] text-[#111111] [text-box:trim-both_cap_alphabetic]">
        {value}
      </p>
    </div>
  )
}

// Figma 5634:108076 (delete), 5634:108496 (hide), 5634:108752 (others)
export default function LogDetailDrawer({
  open,
  onClose,
  log,
  properties = [],
  onRefresh,
}: LogDetailDrawerProps) {
  const [republishing, setRepublishing] = useState(false)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !republishing) onClose()
    }
    if (open) document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose, republishing])

  if (!open || !log) return null

  const action = LOG_ACTION_LABEL[log.action] || log.action
  const system = log.actorType === 'SYSTEM'
  const by = system ? 'النظام' : `${log.actorAdmin?.name || 'مشرف'} (مشرف)`
  const meta = (log.metadata ?? {}) as Record<string, unknown>
  const text = (key: string) =>
    typeof meta[key] === 'string' && meta[key] ? (meta[key] as string) : null

  const ad =
    log.targetType === 'PROPERTY' && log.targetId
      ? properties.find((p) => p.id === log.targetId)
      : undefined
  const tone =
    log.action === 'PROPERTY_DELETED'
      ? 'bg-[#FFF9F9] border-r-2 border-[#9C1E28]'
      : log.action === 'PROPERTY_HIDDEN'
        ? 'bg-[#F9FAFE] border-r-2 border-[#15304D]'
        : 'bg-[#F9FAFE]'
  // «اعادة النشر» while the ad this entry hid is still hidden
  const canRepublish = log.action === 'PROPERTY_HIDDEN' && !!ad?.isHidden && ad.status !== 'DELETED'

  // What the entry recorded, after نوع العملية and بواسطة
  const extra: { label: string; value: string }[] = []
  if (text('planName')) extra.push({ label: 'الباقة', value: text('planName')! })
  if (text('couponName') || text('couponCode'))
    extra.push({ label: 'الكوبون', value: [text('couponName'), text('couponCode')].filter(Boolean).join(' · ') })
  if (text('status')) extra.push({ label: 'الحالة', value: STATUS_LABEL[text('status')!] ?? text('status')! })
  if (text('title')) extra.push({ label: 'العنوان', value: text('title')! })
  if (log.targetType === 'REPORT' && log.targetLabel) extra.push({ label: 'البلاغ', value: log.targetLabel })

  return (
    <div className="fixed inset-0 z-50 font-['Cairo'] flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="تفاصيل العملية"
        className="relative bg-white w-full max-w-125 h-full z-10 flex flex-col text-right"
        dir="rtl"
      >
        <div className="border-b border-[#ECECEC] flex gap-1.5 items-start p-5 shrink-0">
          <div className="flex-1 flex flex-col gap-1 min-w-0">
            <p className="text-[16px] font-bold leading-normal text-[#111111] truncate">
              عملية رقم # <bdi>{logReference(log.id)}</bdi>
              <span className="font-normal"> · </span>
              {action}
            </p>
            <p className="h-5 flex items-center text-[14px] leading-none tracking-[-0.408px] text-[#6B6A6A]">
              {logTime(log.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="size-8 flex items-center justify-center rounded-full hover:bg-[#F1F5F9] shrink-0 cursor-pointer"
          >
            <img src="/icons/sheet-close.svg" width={32} height={32} alt="" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="px-5 pt-4">
            <div className={`rounded-lg pr-4.5 pl-4 py-4 flex flex-col gap-6 ${tone}`}>
              <div className="flex items-start justify-between gap-4">
                <Field label="نوع العملية" value={KIND[log.action] ?? action} />
                <Field label="بواسطة" value={by} />
              </div>
              {text('reason') && <Field label="السبب" value={text('reason')!} wide />}
              {extra.length > 0 && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-6">
                  {extra.map((f) => (
                    <Field key={f.label} label={f.label} value={f.value} />
                  ))}
                </div>
              )}
            </div>
          </div>

          {ad ? (
            <>
              <div className="mx-5 mt-5 pt-5 border-t border-[#ECECEC] flex flex-col gap-3">
                <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none tracking-[0.26px] text-[#6B6A6A]">
                  الاعلان
                </p>
                <p className="text-[16px] font-medium leading-[1.3] text-[#111111]">
                  {log.targetLabel || getAdLabel(ad)}
                </p>
              </div>
              <AdDetailInfo property={ad} showModeration={false} />
            </>
          ) : log.targetType === 'PROPERTY' && log.targetLabel ? (
            <div className="mx-5 mt-5 pt-5 border-t border-[#ECECEC] flex flex-col gap-3">
              <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none tracking-[0.26px] text-[#6B6A6A]">
                الاعلان
              </p>
              <p className="text-[16px] font-medium leading-[1.3] text-[#111111]">{log.targetLabel}</p>
            </div>
          ) : null}
        </div>

        {canRepublish && (
          <div className="border-t border-[#ECECEC] px-5 py-4 shrink-0">
            <button
              type="button"
              onClick={() => setRepublishing(true)}
              className="w-full h-11.5 flex items-center justify-center rounded-3xl bg-primary text-white text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-primary-dark"
            >
              اعادة النشر
            </button>
          </div>
        )}
      </div>

      {/* Figma 5634:112724 (the republish dialog of the ads) */}
      {republishing && ad && (
        <ConfirmActionDialog
          type="republish"
          adLabel={getAdLabel(ad)}
          referenceNumber={ad.referenceNumber}
          onClose={() => setRepublishing(false)}
          onConfirm={async (payload) => {
            await runAdAction(ad, 'republish', payload)
            setRepublishing(false)
            onRefresh?.()
            onClose()
          }}
        />
      )}
    </div>
  )
}
