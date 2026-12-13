'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import type { AdminUserProperty } from '@/lib/admin-users'
import { categoryLabels, formatArabicDate, formatPrice } from '@/lib/property-labels'

// «نوع الإعلان» as a noun (Figma: «بيع»)
const adTypeNouns: Record<string, string> = {
  SALE: 'بيع',
  RENT: 'ايجار',
  EXCHANGE: 'بدل',
  AUCTION: 'مزاد',
  DEAL: 'صفقة',
}

// مرات الحفظ: favorites of the ad; التواصل: chats opened about it
function AdDetailStats({ property }: { property: AdminUserProperty }) {
  const stats = [
    {
      label: 'السعر',
      value: formatPrice(property.price),
      valueClassName: 'text-[#15A72B]',
    },
    { label: 'المشاهدات', value: String(property.views) },
    {
      label: 'التواصل',
      value:
        property.contactsCount != null ? String(property.contactsCount) : '—',
    },
    {
      label: 'مرات الحفظ',
      value: property.savesCount != null ? String(property.savesCount) : '—',
    },
  ]

  return (
    <div className="border-y border-[#ECECEC] flex items-stretch w-full">
      {stats.map((stat, idx) => (
        <div
          key={stat.label}
          className={`flex-1 flex flex-col gap-2.5 px-5 pt-2 pb-3 ${
            idx > 0 ? 'border-r border-[#ECECEC]' : ''
          }`}
        >
          <p className="text-[13px] font-medium leading-[1.2] text-[#6B6A6A] whitespace-nowrap">
            {stat.label}
          </p>
          <p
            className={`h-2.5 flex items-center text-[14px] font-bold leading-none whitespace-nowrap ${stat.valueClassName || 'text-[#111111]'}`}
          >
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 flex flex-col gap-2.5 min-w-0">
      <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none text-[#6B6A6A] tracking-[0.26px]">
        {label}
      </p>
      <p className="h-2.5 flex items-center max-w-full">
        <span className="text-[14px] font-medium leading-normal text-[#111111] tracking-[-0.408px] truncate">
          {value}
        </span>
      </p>
    </div>
  )
}

function featureList(features: unknown): string[] {
  if (!Array.isArray(features)) return []
  return features.filter((f): f is string => typeof f === 'string')
}

function DeletionField({
  label,
  medium,
  children,
}: {
  label: string
  medium?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="flex-1 flex flex-col gap-2.5 min-w-0 text-right">
      <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none text-[#6B6A6A] tracking-[0.26px]">
        {label}
      </p>
      <p
        className={`text-[14px] leading-[1.5] tracking-[-0.408px] text-[#111111] [text-box:trim-both_cap_alphabetic] ${medium ? 'font-medium' : ''}`}
      >
        {children}
      </p>
    </div>
  )
}

// Who deleted or hid the ad, when and why
function ModerationBox({
  tone,
  dateLabel,
  date,
  by,
  reason,
}: {
  tone: 'deleted' | 'hidden'
  dateLabel: string
  date: string
  by: string | undefined
  reason: string | null
}) {
  return (
    <div
      className={`mx-5 border-r-2 rounded-lg pr-4.5 pl-4 py-4 flex flex-col gap-6 ${
        tone === 'deleted'
          ? 'bg-[#FFF9F9] border-[#9C1E28]'
          : 'bg-[#F9FAFE] border-[#15304D]'
      }`}
    >
      <div className="flex items-center justify-between">
        <DeletionField label={dateLabel}>{formatArabicDate(date)}</DeletionField>
        <DeletionField label="بواسطة" medium>
          {by ? `${by} (مشرف)` : 'الإدارة'}
        </DeletionField>
      </div>
      <DeletionField label="السبب">{reason || '—'}</DeletionField>
    </div>
  )
}

export default function AdDetailInfo({
  property,
  showModeration = true,
}: {
  property: AdminUserProperty
  // The who/when/why box; the log details show their own
  showModeration?: boolean
}) {
  const typeLabel = adTypeNouns[property.type] || property.type
  const categoryLabel = categoryLabels[property.category] || property.category

  return (
    // Figma 5634:111320
    <div className="flex flex-col gap-5 w-full pt-4 pb-5" dir="rtl">
      {!showModeration ? null : property.status === 'DELETED' && property.deletion ? (
        // Figma 5634:111494 (D34)
        <ModerationBox
          tone="deleted"
          dateLabel="تاريخ الحذف"
          date={property.deletion.deletedAt}
          by={property.deletion.deletedBy?.name}
          reason={property.deletion.reason}
        />
      ) : property.isHidden && property.hiding ? (
        // Figma 5634:111680
        <ModerationBox
          tone="hidden"
          dateLabel="تاريخ الاخفاء"
          date={property.hiding.hiddenAt}
          by={property.hiding.hiddenBy?.name}
          reason={property.hiding.reason}
        />
      ) : null}
      {property.images?.length > 0 && (
        <div className="flex gap-3.25 items-center w-full px-5">
          {property.images.slice(0, 3).map((src, idx) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={idx}
              src={src}
              alt=""
              className="rounded-md shrink-0 size-20.5 object-cover"
            />
          ))}
        </div>
      )}

      <AdDetailStats property={property} />

      <div className="flex flex-col gap-5 px-5">
        <div className="bg-[rgba(241,245,249,0.3)] rounded-md flex flex-col gap-6 p-3.5 w-full">
          <div className="flex items-center justify-between w-full">
            <InfoRow label="نوع الإعلان" value={typeLabel} />
            <InfoRow label="التصنيف" value={categoryLabel} />
          </div>
          <div className="flex items-center justify-between w-full">
            <InfoRow
              label="المساحة"
              value={
                property.areaSize != null ? `${property.areaSize} م2` : '—'
              }
            />
            <InfoRow label="الموقع" value={property.location} />
          </div>

          {property.type === 'EXCHANGE' ? (
            <>
              {(property.requiredYear || property.requestYear) && (
                <div className="flex flex-col gap-2.5 w-full">
                  <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none text-[#6B6A6A] tracking-[0.26px]">
                    المطلوب
                  </p>
                  {/* Figma 5634:111906: «سنة الطلب» first, a divider between */}
                  <div className="flex items-center gap-2.5 h-4">
                    {[
                      property.requestYear &&
                        `سنة الطلب ${property.requestYear}`,
                      property.requiredYear &&
                        `السنة المطلوبة ${property.requiredYear}`,
                    ]
                      .filter((t): t is string => !!t)
                      .map((text, i) => (
                        <span
                          key={text}
                          className="flex items-center gap-2.5 h-full"
                        >
                          {i > 0 && (
                            <span
                              className="w-px h-full bg-[#D7D7D7]"
                              aria-hidden
                            />
                          )}
                          <span className="flex items-center gap-1">
                            <img
                              src="/icons/exchange-year.svg"
                              width={16}
                              height={16}
                              alt=""
                            />
                            <span className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px] whitespace-nowrap">
                              {text}
                            </span>
                          </span>
                        </span>
                      ))}
                  </div>
                </div>
              )}
              {featureList(property.features).length > 0 && (
                <div className="flex flex-col gap-2.5 w-full">
                  <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none text-[#6B6A6A] tracking-[0.26px]">
                    المزايا
                  </p>
                  {/* Figma 5634:111929: plain text with dividers */}
                  <div className="flex items-center gap-3 flex-wrap">
                    {featureList(property.features).map((feature, i) => (
                      <span
                        key={feature}
                        className="flex items-center gap-3 h-4.5"
                      >
                        {i > 0 && (
                          <span
                            className="w-px h-full bg-[#D7D7D7]"
                            aria-hidden
                          />
                        )}
                        <span className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px] whitespace-nowrap">
                          {feature}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            (property.beds != null ||
              property.baths != null ||
              property.floors != null) && (
              <div className="flex flex-col gap-2.5 w-full">
                <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none text-[#6B6A6A] tracking-[0.26px]">
                  المزايا
                </p>
                {/* Figma 5634:111373: floors, rooms, baths with dividers */}
                <div className="flex items-center gap-4 h-4.5">
                  {[
                    property.floors != null && {
                      icon: 'feat-floors',
                      w: 18,
                      h: 18,
                      text: `${property.floors} دور`,
                    },
                    property.beds != null && {
                      icon: 'feat-bed',
                      w: 16,
                      h: 14.5,
                      text: `${property.beds} غرف`,
                    },
                    property.baths != null && {
                      icon: 'feat-bath',
                      w: 16.1429,
                      h: 14.6429,
                      text: `${property.baths} حمام`,
                    },
                  ]
                    .filter(
                      (
                        f,
                      ): f is {
                        icon: string
                        w: number
                        h: number
                        text: string
                      } => !!f,
                    )
                    .map((f, i) => (
                      <span
                        key={f.icon}
                        className="flex items-center gap-4 h-full"
                      >
                        {i > 0 && (
                          <span
                            className="w-px h-full bg-[#D7D7D7]"
                            aria-hidden
                          />
                        )}
                        <span className="flex items-center gap-1.5">
                          <span className="size-4.5 flex items-center justify-center shrink-0">
                            <img
                              src={`/icons/${f.icon}.svg`}
                              width={f.w}
                              height={f.h}
                              alt=""
                              className={
                                f.icon === 'feat-floors' ? '' : '-scale-y-100'
                              }
                            />
                          </span>
                          <span className="h-2.5 flex items-center text-[14px] font-medium leading-none text-[#111111] tracking-[-0.408px] whitespace-nowrap">
                            {f.text}
                          </span>
                        </span>
                      </span>
                    ))}
                </div>
              </div>
            )
          )}
        </div>

        {property.type === 'RENT' &&
          (property.additionalExpenses || property.rentConditions) && (
            <div className="flex flex-col gap-5 w-full">
              {property.additionalExpenses && (
                <div className="bg-[rgba(241,245,249,0.3)] rounded-md flex flex-col gap-3 p-3.5 w-full">
                  <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none text-[#6B6A6A] tracking-[0.26px]">
                    المصاريف الإضافية
                  </p>
                  <p className="text-[14px] font-medium leading-normal text-[#111111] tracking-[-0.408px] text-right whitespace-pre-line [text-box:trim-both_cap_alphabetic]">
                    {property.additionalExpenses}
                  </p>
                </div>
              )}
              {property.rentConditions && (
                <div className="bg-[rgba(241,245,249,0.3)] rounded-md flex flex-col gap-3 p-3.5 w-full">
                  <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none text-[#6B6A6A] tracking-[0.26px]">
                    شروط الايجار
                  </p>
                  <p className="text-[14px] font-medium leading-normal text-[#111111] tracking-[-0.408px] text-right whitespace-pre-line [text-box:trim-both_cap_alphabetic]">
                    {property.rentConditions}
                  </p>
                </div>
              )}
            </div>
          )}

        {property.description && (
          <div className="bg-[rgba(241,245,249,0.3)] rounded-md flex flex-col gap-3 p-3.5 w-full">
            <p className="h-2.5 flex items-center text-[13px] font-semibold leading-none text-[#6B6A6A] tracking-[0.26px]">
              الوصف
            </p>
            <p className="text-[14px] font-medium leading-normal text-[#111111] tracking-[-0.408px] text-right [text-box:trim-both_cap_alphabetic]">
              {property.description}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
