'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { useCallback, useEffect, useState } from 'react'
import {
  AdminServiceInvoice,
  fetchUserServiceInvoices,
} from '@/lib/admin-requests'
import { formatArabicDate } from '@/lib/property-labels'
import InvoicePrint from './InvoicePrint'
import TabPager from './TabPager'

const PAGE_SIZE = 4

// The card's line under the divider (Figma 5634:107009)
function statusLine(inv: AdminServiceInvoice): string {
  if (inv.paymentStatus === 'PAID' && inv.paidAt) {
    return `تم الدفع في: ${formatArabicDate(inv.paidAt)}`
  }
  if (inv.paymentStatus === 'CANCELLED') return 'ملغاة'
  const due = inv.dueDate ? ` · الاستحقاق: ${formatArabicDate(inv.dueDate)}` : ''
  return `${inv.paymentStatus === 'OVERDUE' ? 'متأخرة' : 'بانتظار الدفع'}${due}`
}

function amount(value: number): string {
  return `${value.toLocaleString('en-US', { maximumFractionDigits: 3 })} د.ك`
}

/**
 * «فواتير الخدمات» (Figma 5634:106914): the invoices companies sent to the
 * persona, 4 a page; «تحميل» prints one (D35). The empty state is
 * 5634:107225.
 */
export default function ServiceInvoicesView({
  userId,
  identityId,
  onLoaded,
}: {
  userId: string
  identityId?: string
  onLoaded?: (invoices: AdminServiceInvoice[]) => void
}) {
  const [invoices, setInvoices] = useState<AdminServiceInvoice[] | null>(null)
  const [error, setError] = useState(false)
  const [page, setPage] = useState(1)
  const [printing, setPrinting] = useState<AdminServiceInvoice | null>(null)

  useEffect(() => {
    let live = true
    setInvoices(null)
    setError(false)
    fetchUserServiceInvoices(userId, identityId)
      .then((rows) => {
        if (!live) return
        setInvoices(rows)
        onLoaded?.(rows)
      })
      .catch(() => live && setError(true))
    return () => {
      live = false
    }
  }, [userId, identityId, onLoaded])

  const donePrinting = useCallback(() => setPrinting(null), [])

  if (error) {
    return (
      <p role="alert" className="py-16 text-center text-[14px] text-[#9C1E28]">
        تعذر تحميل فواتير الخدمات.
      </p>
    )
  }
  if (!invoices) {
    return <p className="py-16 text-center text-[14px] text-[#6B6A6A]">جاري التحميل...</p>
  }
  if (invoices.length === 0) {
    return (
      // Figma 5634:107225
      <div className="flex flex-col gap-3 items-center text-center w-full pt-16 pb-10 px-5">
        <img src="/icons/empty-invoices.svg" width={112} height={77} alt="" />
        <div className="flex flex-col gap-2 items-center">
          <h4 className="text-[16px] font-bold leading-normal text-[#111111]">
            لا توجد فواتير خدمات حتى الان
          </h4>
          <p className="h-2.5 flex items-center text-[14px] font-semibold leading-none tracking-[0.28px] text-[#6B6A6A]">
            لا توجد فواتير للخدمات حاليا، سوف تظهر هنا فور اضافتها.
          </p>
        </div>
      </div>
    )
  }

  const pages = Math.max(1, Math.ceil(invoices.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = invoices.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  return (
    <>
      <div className="flex flex-col gap-3 px-5 pt-3.5 pb-4">
        {shown.map((inv) => (
          // Figma 5634:106997
          <article
            key={inv.id}
            className="bg-white border border-[#ECECEC] rounded-md px-4 pt-4 flex flex-col"
          >
            <div className="flex items-start justify-between pb-3 border-b-[0.5px] border-[#ECECEC]">
              <div className="flex flex-col gap-2.5 items-start text-right">
                <p className="h-2.5 flex items-center text-[14px] font-semibold leading-none tracking-[0.28px] text-[#111111]">
                  {inv.invoiceNo}
                </p>
                <p className="text-[12px] font-medium leading-[1.2] text-[#6B6A6A]">
                  {inv.title}
                </p>
              </div>
              <p
                className={`h-3 flex items-center text-[16px] font-bold leading-none whitespace-nowrap ${
                  inv.paymentStatus === 'CANCELLED' ? 'text-[#A0A0A0] line-through' : 'text-[#15A72B]'
                }`}
              >
                {amount(inv.total)}
              </p>
            </div>
            <div className="flex items-center justify-between h-10 py-0.5">
              <p className="text-[12px] font-medium leading-[1.2] text-[#111111]">
                {statusLine(inv)}
              </p>
              <button
                type="button"
                onClick={() => setPrinting(inv)}
                className="flex items-center gap-0.5 h-10 cursor-pointer hover:opacity-70"
              >
                <img src="/icons/invoice-download.svg" width={14} height={14} alt="" />
                <span className="text-[13px] font-bold leading-[1.5] tracking-[0.26px] text-primary">
                  تحميل
                </span>
              </button>
            </div>
          </article>
        ))}
      </div>
      <TabPager
        page={current}
        pages={pages}
        shown={shown.length}
        total={invoices.length}
        noun="فواتير"
        onPage={setPage}
      />
      {printing && <InvoicePrint invoice={printing} onDone={donePrinting} />}
    </>
  )
}
