'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { useEffect, useState } from 'react'
import { Phone, MessageCircle, Star } from 'lucide-react'
import type { UserRequestItem } from './UserRequestsTabContent'
import { STATUS_LABELS, STATUS_STYLES } from './requests.types'
import type { RequestCompany } from './requests.types'
import { formatArabicDate } from '@/lib/property-labels'
import PhotoViewer from './PhotoViewer'

export interface RequestDetailSheetProps {
  request: UserRequestItem
  onClose: () => void
  // The requester's card: shown to a company looking at its requests, not
  // on the requester's own page (Figma 5634:109931)
  showClient?: boolean
}

const chip =
  'h-5 flex items-center px-1.5 rounded-tl-[10px] rounded-bl-[10px] rounded-tr-lg text-[12px] font-medium leading-[1.2] tracking-[-0.408px] whitespace-nowrap'

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 flex flex-col gap-2.5 min-w-0 text-right">
      <p className="text-[13px] font-semibold leading-3.75 text-[#6B6A6A]">
        {label}
      </p>
      <p className="h-2.5 flex items-center">
        <span className="text-[14px] font-medium leading-normal tracking-[-0.408px] text-[#111111] truncate">
          {value}
        </span>
      </p>
    </div>
  )
}

function CompanyRow({ company }: { company: RequestCompany }) {
  return (
    <div className="flex items-start justify-between gap-3 w-full">
      <div className="flex flex-col gap-2 min-w-0 text-right">
        <p className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#111111]">
          {company.name}
        </p>
        {company.services && (
          <p className="text-[13px] font-medium leading-[1.2] text-[#6B6A6A] truncate">
            {company.services}
          </p>
        )}
      </div>
      <a
        href={`/users/${company.userId}?identity=${company.identityId}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`فتح حساب ${company.name}`}
        className="shrink-0 hover:opacity-70"
      >
        <img src="/icons/report-open.svg" width={20} height={20} alt="" />
      </a>
    </div>
  )
}

function fileName(url: string): string {
  try {
    const last = new URL(url).pathname.split('/').filter(Boolean).pop()
    return last ? decodeURIComponent(last) : url
  } catch {
    return url
  }
}

const divider = <div className="h-px w-full bg-[#ECECEC]" aria-hidden />

export default function RequestDetailSheet({
  request,
  onClose,
  showClient = true,
}: RequestDetailSheetProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const [viewing, setViewing] = useState<string | null>(null)
  const client = showClient ? request.client : undefined
  const images = request.images || []
  const isPublic = request.type === 'public'
  const companies = isPublic
    ? (request.offerCompanies ?? [])
    : request.targetCompany
      ? [request.targetCompany]
      : []
  const updated = request.updatedAt
    ? formatArabicDate(request.updatedAt)
    : request.date

  return (
    <div className="fixed inset-0 z-50 font-['Cairo'] flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Figma 5634:109931 (private) / 5634:110224 (general) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="تفاصيل الطلب"
        className="relative bg-white w-full max-w-125 h-full z-10 flex flex-col overflow-y-auto text-right"
        dir="rtl"
      >
        <div className="border-b border-[#ECECEC] flex gap-1.5 items-start p-5 shrink-0">
          <div className="flex-1 flex flex-col gap-1 min-w-0">
            <p className="text-[16px] font-bold leading-normal text-[#111111] truncate">
              {request.title}
              <span className="font-normal"> · </span>
              {request.code}
            </p>
            <div className="flex items-center gap-2 h-5">
              <span className="h-2.5 flex items-center text-[14px] leading-none tracking-[-0.408px] text-[#6B6A6A] whitespace-nowrap">
                {request.date}
              </span>
              <span className={`${chip} ${STATUS_STYLES[request.status]}`}>
                {STATUS_LABELS[request.status]}
              </span>
              <span className={`${chip} bg-[#F4F8EE] text-[#111111] px-2`}>
                {isPublic ? 'عام' : 'خاص'}
              </span>
            </div>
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

        <div className="flex flex-col gap-5 px-5 pt-4 pb-5 flex-1">
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <Field label="مجال التخصص" value={request.serviceType || '—'} />
              <Field label="نوع الخدمة" value={request.offerType || '—'} />
            </div>
            <div className="flex items-center justify-between">
              <Field label="نطاق السعر" value={request.priceRange || '—'} />
              <Field label="الموقع" value={request.location || '—'} />
            </div>
            <div className="flex items-center justify-between">
              {isPublic ? (
                <>
                  <Field
                    label="عدد العروض"
                    value={
                      request.offersCount
                        ? String(request.offersCount)
                        : 'ـــــــ'
                    }
                  />
                  <Field label="اخر تحديث" value={updated} />
                </>
              ) : (
                <>
                  <Field label="آخر تحديث" value={updated} />
                  <div className="flex-1" />
                </>
              )}
            </div>
          </div>

          {companies.length > 0 && (
            <>
              {divider}
              <div className="flex flex-col gap-3.5">
                <p className="text-[13px] font-semibold leading-3.75 text-[#6B6A6A]">
                  {isPublic ? 'الشركات' : 'الشركة'}
                </p>
                {companies.map((c) => (
                  <CompanyRow key={c.identityId} company={c} />
                ))}
              </div>
            </>
          )}

          {request.description && (
            <>
              {divider}
              <div className="flex flex-col gap-3">
                <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none tracking-[0.26px] text-[#6B6A6A]">
                  الوصف
                </p>
                <p className="text-[14px] font-medium leading-normal tracking-[-0.408px] text-[#111111] whitespace-pre-line [text-box:trim-both_cap_alphabetic]">
                  {request.description}
                </p>
              </div>
            </>
          )}

          {images.length > 0 && (
            <>
              {divider}
              <div className="flex flex-col gap-3">
                <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none tracking-[0.26px] text-[#6B6A6A]">
                  مرفقات
                </p>
                <div className="flex flex-wrap gap-2">
                  {images.map((url) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setViewing(url)}
                      className="h-9.75 flex items-center gap-2 px-2.75 rounded-[11.5px] border border-[#E2E8F0] bg-[#F9FAFE] max-w-full cursor-pointer hover:bg-white"
                    >
                      <img
                        src="/icons/attach-file.svg"
                        width={13.125}
                        height={13.125}
                        alt=""
                      />
                      <span
                        className="text-[12px] font-medium leading-[1.2] text-[#111111] truncate max-w-55"
                        dir="ltr"
                      >
                        {fileName(url)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Client Info Box with Contact Actions  */}
          {client && (
            <div className="bg-[#F8FAFC] border border-[#ECECEC] rounded-2xl p-4 flex items-center justify-between mt-auto">
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-full bg-[#E2E8F0] flex items-center justify-center font-bold text-[16px] text-[#111111] shrink-0 overflow-hidden">
                  {client.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={client.avatarUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    client.name.charAt(0)
                  )}
                </div>
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-bold text-[#111111]">
                      {client.name}
                    </span>
                    {client.rating != null && (
                      <span className="text-[12px] font-bold text-[#111111] flex items-center gap-0.5">
                        {client.rating}{' '}
                        <Star className="w-3.5 h-3.5 fill-[#EAB308] text-[#EAB308]" />
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#6B6A6A]">
                    {client.joinedDateLabel
                      ? `مضيف منذ ${client.joinedDateLabel}`
                      : ''}
                    {client.previousOffers
                      ? ` • ${client.previousOffers} عروض سابقة`
                      : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {client.whatsapp && (
                  <a
                    href={`https://wa.me/${client.whatsapp.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="size-9 rounded-full border border-[#ECECEC] bg-white flex items-center justify-center text-[#047857] hover:bg-slate-50 transition-colors cursor-pointer"
                    title="واتساب"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </a>
                )}
                {client.phone && (
                  <a
                    href={`tel:${client.phone}`}
                    className="size-9 rounded-full border border-[#ECECEC] bg-white flex items-center justify-center text-primary hover:bg-slate-50 transition-colors cursor-pointer"
                    title="اتصال"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      {viewing && (
        <PhotoViewer src={viewing} onClose={() => setViewing(null)} />
      )}
    </div>
  )
}
