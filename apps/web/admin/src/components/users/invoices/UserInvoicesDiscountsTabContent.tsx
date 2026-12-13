'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { useCallback, useEffect, useState } from 'react'
import {
  AdminCouponHistoryRow,
  AdminInvoiceRow,
  fetchUserCouponHistory,
  fetchUserInvoices,
} from '@/lib/admin-invoices'
import type { AdminServiceInvoice } from '@/lib/admin-requests'
import {
  INVOICE_STATUS_LABEL,
  INVOICE_STATUS_STYLE,
} from '@/lib/invoice-labels'
import { formatArabicDate } from '@/lib/property-labels'
import { formatRelativeArabicTime } from '@/lib/admin-dashboard'
import InvoicePrint from '@/components/users/requests/InvoicePrint'
import AddCouponModal from '@/components/users/AddCouponModal'

function csvCell(value: string | number): string {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function exportInvoicesCsv(invoices: AdminInvoiceRow[]) {
  const header = [
    'رقم الفاتورة',
    'الباقة',
    'المبلغ (د.ك)',
    'الخصم (د.ك)',
    'الحالة',
    'تاريخ الطلب',
  ]
  const rows = invoices.map((inv) => [
    inv.invoiceNo,
    inv.planName,
    inv.amount,
    inv.discountAmount ?? 0,
    INVOICE_STATUS_LABEL[inv.status],
    formatArabicDate(inv.createdAt),
  ])
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'invoices.csv'
  link.click()
  URL.revokeObjectURL(url)
}

const money = (v: number) =>
  `${v.toLocaleString('en-US', { maximumFractionDigits: 3 })} د.ك`

// «%10 (20 د.ك)»: the code's share of the price, then the amount
function discountText(inv: AdminInvoiceRow): string {
  const off = inv.discountAmount ?? 0
  if (off <= 0) return '—'
  const before = inv.originalAmount ?? inv.amount + off
  const pct = before > 0 ? Math.round((off / before) * 100) : 0
  return `%${pct} (${money(off)})`
}

// Within a day «منذ ساعتين», else the date (as the requests list)
function invoiceDate(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime()
  return ms >= 0 && ms < 86_400_000
    ? formatRelativeArabicTime(iso)
    : formatArabicDate(iso)
}

function validityText(c: AdminCouponHistoryRow): string {
  if (!c.validUntil) return 'بلا تاريخ انتهاء'
  const end = new Date(c.validUntil)
  const ms = end.getTime() - Date.now()
  if (ms <= 0) return `انتهى في: ${formatArabicDate(c.validUntil)}`
  const days = Math.floor(ms / 86_400_000)
  if (days === 0) return `صالح حتى: ${formatArabicDate(c.validUntil)} (ينتهي اليوم)`
  const left =
    days === 1 ? 'يوم واحد' : days === 2 ? 'يومين' : days <= 10 ? `${days} أيام` : `${days} يوماً`
  return `صالح حتى: ${formatArabicDate(c.validUntil)} (ينتهي خلال ${left})`
}

// A Buyootna invoice in the print view of D35
function toPrintable(
  inv: AdminInvoiceRow,
  clientName: string,
): AdminServiceInvoice {
  const off = inv.discountAmount ?? 0
  return {
    id: inv.id,
    invoiceNo: inv.invoiceNo,
    title: inv.planName,
    clientName,
    clientType: '',
    clientNo: null,
    clientLocation: null,
    project: inv.planDetails,
    warrantyMonths: null,
    issueDate: inv.createdAt,
    dueDate: inv.dueDate,
    paymentStatus: inv.status,
    paidAt: inv.paidAt,
    items: [
      {
        name: inv.planName,
        qty: 1,
        price: inv.originalAmount ?? inv.amount + off,
      },
    ],
    subtotal: inv.originalAmount ?? inv.amount + off,
    discount: off,
    total: inv.amount,
    company: { name: 'بيوتنا | Buyootna', logoUrl: null, specialty: null },
  }
}

const sectionHead =
  'border-b border-[#ECECEC] flex items-center justify-between gap-1.5 px-5 py-3'

export default function UserInvoicesDiscountsTabContent({
  userId,
  identityId,
  userName,
  userEmail,
}: {
  userId: string
  identityId?: string
  userName: string
  userEmail?: string | null
}) {
  const [invoices, setInvoices] = useState<AdminInvoiceRow[]>([])
  const [coupons, setCoupons] = useState<AdminCouponHistoryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [printing, setPrinting] = useState<AdminServiceInvoice | null>(null)
  const [couponOpen, setCouponOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError(false)
      const [invoiceRows, couponRows] = await Promise.all([
        fetchUserInvoices(userId, identityId),
        fetchUserCouponHistory(userId),
      ])
      setInvoices(invoiceRows)
      setCoupons(couponRows)
    } catch (err) {
      console.error('Failed to load invoices/coupons:', err)
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [userId, identityId])

  useEffect(() => {
    load()
  }, [load])

  const donePrinting = useCallback(() => setPrinting(null), [])

  if (loading) {
    return (
      <div className="w-full py-16 text-center text-[#6B6A6A] font-['Cairo']">
        جاري التحميل...
      </div>
    )
  }
  if (error) {
    return (
      <p
        role="alert"
        className="w-full py-16 text-center text-[14px] text-[#9C1E28] font-['Cairo']"
      >
        تعذر تحميل الفواتير والخصومات.
      </p>
    )
  }

  const couponModal = (
    <AddCouponModal
      user={{ id: userId, name: userName, email: userEmail ?? undefined }}
      isOpen={couponOpen}
      onClose={() => setCouponOpen(false)}
      onSuccess={() => {
        setCouponOpen(false)
        load()
      }}
    />
  )

  if (invoices.length === 0 && coupons.length === 0) {
    return (
      // Figma 5634:109867
      <div
        className="flex flex-col gap-3 items-center text-center w-full pt-20 pb-10 font-['Cairo']"
        dir="rtl"
      >
        <img src="/icons/empty-invoices.svg" width={112} height={77} alt="" />
        <div className="flex flex-col gap-2 items-center max-w-85">
          <h3 className="text-[16px] font-bold leading-normal text-[#111111]">
            لا توجد فواتير حتى الآن
          </h3>
          <p className="text-[14px] font-semibold leading-normal tracking-[0.28px] text-[#6B6A6A]">
            ستظهر فواتير الاشتراكات والمدفوعات هنا عند إجراء أي عملية شراء من
            المستخدم.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 w-full font-['Cairo']" dir="rtl">
      {/* Figma 5634:107656: الفواتير */}
      <section className="bg-white border border-[#ECECEC] rounded-lg flex flex-col gap-4 pb-4 w-full">
        <div className={sectionHead}>
          <h3 className="text-[18px] font-bold leading-normal tracking-[-0.408px] text-[#111111]">
            الفواتير
          </h3>
          <button
            type="button"
            onClick={() => exportInvoicesCsv(invoices)}
            disabled={invoices.length === 0}
            className="h-8.5 flex items-center gap-2 px-3 rounded-md cursor-pointer hover:bg-[#F8FAFC] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <img
              src="/icons/export-download.svg"
              width={16}
              height={16}
              alt=""
            />
            <span className="text-[14px] font-bold tracking-[-0.408px] text-[#111111]">
              تصدير الكل
            </span>
          </button>
        </div>

        {invoices.length === 0 ? (
          <p className="text-[13px] text-[#6B6A6A] text-center py-6">
            لا توجد فواتير لهذا المستخدم.
          </p>
        ) : (
          <table className="w-full text-right">
            <thead>
              <tr className="bg-[#F7FAF9] border-y border-[#ECECEC] h-11">
                {[
                  'رقم الفاتورة',
                  'المبلغ',
                  'الخصم',
                  'الحالة',
                  'تاريخ الطلب',
                  'الاجراءات',
                ].map((h, i) => (
                  <th
                    key={h}
                    scope="col"
                    className={`text-[12px] font-semibold leading-[16.5px] text-[#6B6A6A] ${
                      i === 0 ? 'pr-6 w-51.5' : i === 5 ? 'pl-5 w-25' : ''
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr
                  key={inv.id}
                  className="h-12 border-b-[0.5px] border-[#ECECEC]"
                >
                  <td
                    className="pr-6 text-[13px] leading-normal text-[#111111]"
                    dir="ltr"
                    style={{ textAlign: 'right' }}
                  >
                    {inv.invoiceNo}
                  </td>
                  <td className="text-[13px] leading-[19.5px] text-[#111111] whitespace-nowrap">
                    {money(inv.amount)}
                  </td>
                  <td className="text-[13px] leading-[19.5px] text-[#6B6A6A] whitespace-nowrap">
                    {discountText(inv)}
                  </td>
                  <td>
                    <span
                      className={`inline-flex items-center h-5 px-1.5 rounded-full text-[12px] font-medium leading-[1.2] whitespace-nowrap ${INVOICE_STATUS_STYLE[inv.status]}`}
                    >
                      {INVOICE_STATUS_LABEL[inv.status]}
                    </span>
                  </td>
                  <td className="text-[13px] leading-[19.5px] text-[#6B6A6A] whitespace-nowrap">
                    {invoiceDate(inv.createdAt)}
                  </td>
                  <td className="pl-5">
                    <button
                      type="button"
                      onClick={() => setPrinting(toPrintable(inv, userName))}
                      className="h-8.5 flex items-center gap-1 px-3 rounded-md cursor-pointer hover:bg-[#F1F5F9]"
                    >
                      <img
                        src="/icons/invoice-row-download.svg"
                        width={16}
                        height={16}
                        alt=""
                      />
                      <span className="text-[13px] font-bold leading-none text-primary">
                        تحميل
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Figma 5634:107656: اكواد الخصم */}
      <section className="bg-white border border-[#ECECEC] rounded-lg flex flex-col gap-4 w-full">
        <div className={`${sectionHead} h-14.5`}>
          <h3 className="text-[16px] font-bold leading-normal tracking-[-0.408px] text-[#111111]">
            اكواد الخصم
          </h3>
          <button
            type="button"
            onClick={() => setCouponOpen(true)}
            className="h-8.5 flex items-center gap-2 px-3 rounded-xl bg-primary cursor-pointer hover:bg-primary-dark"
          >
            <img src="/icons/coupon-add.svg" width={16} height={16} alt="" />
            <span className="h-2.5 flex items-center text-[14px] font-bold leading-none tracking-[-0.408px] text-white">
              اضافة كوبون
            </span>
          </button>
        </div>
        {coupons.length === 0 ? (
          <p className="text-[13px] text-[#6B6A6A] text-center pb-6">
            لم تُمنح كوبونات لهذا المستخدم.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 px-5 pb-4">
            {coupons.map((c) => {
              const active = c.status === 'ACTIVE'
              return (
                <div
                  key={c.id}
                  className="bg-[#F9FAFE] border border-[#ECECEC] rounded-lg p-4 flex items-center gap-3"
                >
                  <div className="flex-1 flex flex-col gap-3 text-right min-w-0">
                    <div className="flex flex-col gap-2.75 text-[#111111]">
                      <p className="h-3 flex items-center text-[16px] font-semibold leading-none">
                        {c.couponName || c.couponCode}
                      </p>
                      <p
                        className="h-2.5 flex items-center text-[14px] leading-none tracking-[-0.408px]"
                        dir="ltr"
                        style={{ justifyContent: 'flex-end' }}
                      >
                        {c.couponCode}
                      </p>
                    </div>
                    <p className="h-2.5 flex items-center text-[14px] leading-none tracking-[-0.408px] text-[#6B6A6A]">
                      {validityText(c)}
                    </p>
                  </div>
                  <span
                    className={`h-5 flex items-center px-1.5 rounded-br-[10px] rounded-tl-lg rounded-tr-[10px] text-[12px] font-medium leading-[1.2] whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[rgba(18,194,129,0.1)] text-[#018B1B]'
                        : 'bg-[#F4F8EE] text-[#6B6A6A] px-2'
                    }`}
                  >
                    {active ? 'نشط' : 'منتهي'}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {couponModal}
      {printing && <InvoicePrint invoice={printing} onDone={donePrinting} />}
    </div>
  )
}
