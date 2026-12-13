'use client'

/* eslint-disable @next/next/no-img-element -- the company's logo, a remote URL */
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { AdminServiceInvoice } from '@/lib/admin-requests'

const NAVY = '#3A5C7D'
const GOLD = '#C9A46A'

const STATUS: Record<AdminServiceInvoice['paymentStatus'], string> = {
  PAID: 'مدفوعة',
  OVERDUE: 'متأخرة',
  PENDING: 'بانتظار الدفع',
  CANCELLED: 'ملغاة',
}

const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
]

// «29 نوفمبر 2026» with Latin digits, as the app's invoice
export function invoiceDay(value: string | null | undefined): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

// «600.000 د.ك»: three decimals, as the app's invoice
export function invoiceMoney(value: number): string {
  const n = Number.isFinite(value) ? value : 0
  return `${n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} د.ك`
}

function warranty(value: string | null): string | null {
  const text = value?.trim()
  if (!text) return null
  const n = Number(text)
  if (!Number.isFinite(n)) return text
  if (n === 1) return 'شهر واحد'
  if (n === 2) return 'شهران'
  return n >= 3 && n <= 10 ? `${n} أشهر` : `${n} شهراً`
}

function Line({ label, value }: { label: string; value: string | null }) {
  if (!value) return null
  return (
    <div>
      <b>{label}:</b> {value}
    </div>
  )
}

/**
 * «تحميل» (D35): the invoice as the app prints it (company, invoice and
 * client, the service, items and totals), printed from this page; the
 * browser's «Save as PDF» makes the file. Unmounts after printing.
 */
export default function InvoicePrint({
  invoice,
  onDone,
}: {
  invoice: AdminServiceInvoice
  onDone: () => void
}) {
  useEffect(() => {
    const done = () => onDone()
    window.addEventListener('afterprint', done)
    // Let the portal paint before the print dialog takes the page
    const t = window.setTimeout(() => window.print(), 50)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('afterprint', done)
    }
  }, [onDone])

  const w = warranty(invoice.warrantyMonths)
  return createPortal(
    <div className="invoice-print" dir="rtl">
      <style>{`
        @media screen { .invoice-print { display: none; } }
        @media print {
          @page { size: A4; margin: 14mm; }
          body > *:not(.invoice-print) { display: none !important; }
          .invoice-print { display: block; font-family: 'Cairo', sans-serif; color: #111; font-size: 10pt; line-height: 1.6;
            -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .invoice-print .top { display: flex; justify-content: space-between; align-items: flex-start; }
          .invoice-print .brand .name { color: ${NAVY}; font-weight: 700; }
          .invoice-print .brand .via { color: ${NAVY}; font-size: 8pt; }
          .invoice-print .logo { max-width: 150pt; height: 46pt; object-fit: contain; }
          .invoice-print .parties { display: flex; margin-top: 28pt; }
          .invoice-print .parties > div { flex: 1; }
          .invoice-print .service { margin-top: 18pt; color: ${NAVY}; }
          .invoice-print table { width: 100%; border-collapse: collapse; margin-top: 16pt; }
          .invoice-print th { background: ${NAVY}; color: #fff; text-align: right; padding: 8pt 14pt; }
          .invoice-print td { padding: 8pt 14pt; }
          .invoice-print tbody tr:nth-child(odd) td { background: #FAFAFA; }
          .invoice-print tbody tr:nth-child(even) td { background: #E6E9ED; }
          .invoice-print .amount { text-align: left; font-weight: 700; }
          .invoice-print .totals { display: flex; justify-content: space-between; background: ${NAVY}; color: #fff; font-weight: 700; padding: 8pt 14pt; }
          .invoice-print .totals .values { text-align: left; }
          .invoice-print .sign { margin-top: 22pt; font-size: 8pt; }
          .invoice-print .sign .name { color: ${NAVY}; font-weight: 700; }
          .invoice-print .gold { color: ${GOLD}; }
        }
      `}</style>
      <div className="top">
        <div className="brand">
          <div className="name">{invoice.company.name}</div>
          {invoice.company.specialty && <div className="name">{invoice.company.specialty}</div>}
          {/* A company's invoice; Buyootna's own says nothing of the kind */}
          {!invoice.company.name.includes('Buyootna') && (
            <div className="via">تم إصدار الفاتورة عبر منصة بيوتنا | Buyootna</div>
          )}
        </div>
        {invoice.company.logoUrl ? (
          <img className="logo" src={invoice.company.logoUrl} alt="" />
        ) : (
          <div className="name gold" style={{ fontWeight: 700, fontSize: '16pt' }}>
            بيوتنا
          </div>
        )}
      </div>

      <div className="parties">
        <div>
          <Line label="رقم الفاتورة" value={invoice.invoiceNo} />
          <Line label="تاريخ الإصدار" value={invoiceDay(invoice.issueDate)} />
          <Line label="تاريخ الاستحقاق" value={invoiceDay(invoice.dueDate)} />
          <Line label="حالة الفاتورة" value={STATUS[invoice.paymentStatus]} />
        </div>
        <div>
          <Line label="اسم العميل" value={invoice.clientName} />
          <Line label="نوع العميل" value={invoice.clientType} />
          <Line label="الموقع" value={invoice.clientLocation} />
          <Line label="رقم العميل" value={invoice.clientNo} />
        </div>
      </div>

      <div className="service">
        <div>
          الخدمة الرئيسية: <b>{invoice.title}</b>
        </div>
        {invoice.project && (
          <div>
            المشروع: <b>{invoice.project}</b>
          </div>
        )}
        {w && (
          <div>
            مدة كفالة الخدمة: <b>{w}</b>
          </div>
        )}
      </div>

      <table>
        <thead>
          <tr>
            <th style={{ width: '48%' }}>وصف الخدمة</th>
            <th>الكمية</th>
            <th className="amount">المبلغ</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, i) => (
            <tr key={i}>
              <td>{item.name}</td>
              <td>{String(item.qty).padStart(2, '0')}</td>
              <td className="amount">{invoiceMoney(item.price * item.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="totals">
        <div>
          {invoice.discount > 0 && <div>الخصم</div>}
          <div>الإجمالي المستحق</div>
        </div>
        <div className="values">
          {invoice.discount > 0 && <div>{invoiceMoney(invoice.discount)}</div>}
          <div>{invoiceMoney(invoice.total)}</div>
        </div>
      </div>

      <div className="sign">
        <div className="name">بيوتنا | Buyootna</div>
        <div>منصة تجمع العقار والخدمات والفرص في مكان واحد.</div>
      </div>
    </div>,
    document.body,
  )
}
