import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { getPublicInvoice, type PublicInvoice } from '@/lib/data'
import { formatNumber } from '@/lib/format'

import PrintButton from './PrintButton'

interface PageProps {
  params: Promise<{ token: string }>
}

// Personal: never in search results, never shown as a link preview
export const metadata: Metadata = {
  title: 'فاتورة — بيوتنا',
  robots: { index: false, follow: false, nocache: true },
}

const MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
]

/** "5 مايو 2026", in Kuwait time and English digits (as in the app). */
function day(iso: string | null): string | null {
  if (!iso) return null
  const d = new Date(new Date(iso).getTime() + 3 * 3_600_000)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/** "1,300.000 د.ك" — the number first (owner). */
const money = (value: number) => `${formatNumber(Number(value.toFixed(3)))} د.ك`

function warranty(value: string | null): string | null {
  const text = value?.trim()
  if (!text) return null
  const n = Number(text)
  if (!Number.isFinite(n)) return text
  if (n === 1) return 'شهر واحد'
  if (n === 2) return 'شهران'
  return n >= 3 && n <= 10 ? `${n} أشهر` : `${n} شهراً`
}

const STATUS: Record<
  PublicInvoice['paymentStatus'],
  { label: string; tone: string }
> = {
  PAID: { label: 'مدفوعة', tone: 'bg-[#E1EFEC] text-[#15A72B]' },
  PENDING: { label: 'بانتظار الدفع', tone: 'bg-[#FFF5BA] text-[#B97500]' },
  OVERDUE: { label: 'متأخرة', tone: 'bg-[#FDECEC] text-[#9C1E28]' },
  CANCELLED: { label: 'ملغاة', tone: 'bg-[#FDECEC] text-[#9C1E28]' },
}

function Line({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-end font-semibold text-ink">{value}</span>
    </div>
  )
}

/**
 * The invoice a company sent a client outside the app (the private link in
 * the email / SMS), in the «BUYOOTNA IVC1» design's sections: who issued
 * it, the invoice and client details, the service, the items and the
 * total. A cancelled invoice says so on top.
 */
export default async function PublicInvoicePage({ params }: PageProps) {
  const invoice = await getPublicInvoice((await params).token)
  if (!invoice) notFound()

  const status = STATUS[invoice.paymentStatus]
  const company = invoice.company

  return (
    <main className="mx-auto w-full max-w-180 px-4 py-8 print:py-0">
      {invoice.paymentStatus === 'CANCELLED' && (
        <p
          data-testid="invoice-cancelled"
          className="mb-4 rounded-lg bg-[#FDECEC] py-3 text-center font-bold text-[#9C1E28]"
        >
          ألغت الشركة هذه الفاتورة
        </p>
      )}

      <article
        data-testid="public-invoice"
        className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm print:border-0 print:shadow-none"
      >
        <header className="flex items-center gap-4 bg-brand px-6 py-5 text-white">
          <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white">
            {company.logoUrl ? (
              // The company's own logo, wherever it uploaded it
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={company.logoUrl}
                alt=""
                className="size-full object-cover"
              />
            ) : (
              <span className="text-xl font-bold text-brand">
                {company.name.trim().charAt(0)}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold">{company.name}</h1>
            {company.specialty && (
              <p className="truncate text-sm text-accent-light">
                {company.specialty}
              </p>
            )}
            <p className="text-xs text-white/70">
              تم إصدار الفاتورة عبر منصة بيوتنا | Buyootna
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${status.tone}`}
          >
            {status.label}
          </span>
        </header>

        <section className="grid gap-x-8 border-b border-line px-6 py-5 md:grid-cols-2">
          <div>
            <Line label="رقم الفاتورة" value={invoice.invoiceNo} />
            <Line label="تاريخ الإصدار" value={day(invoice.issueDate)} />
            <Line label="تاريخ الاستحقاق" value={day(invoice.dueDate)} />
            <Line label="تاريخ الدفع" value={day(invoice.paidAt)} />
          </div>
          <div>
            <Line label="اسم العميل" value={invoice.clientName} />
            <Line label="نوع العميل" value={invoice.clientType} />
            <Line label="الموقع" value={invoice.clientLocation} />
            <Line label="رقم العميل" value={invoice.clientNo} />
          </div>
        </section>

        <section className="border-b border-line px-6 py-4">
          <Line label="الخدمة الرئيسية" value={invoice.title} />
          <Line label="المشروع" value={invoice.project} />
          <Line
            label="مدة كفالة الخدمة"
            value={warranty(invoice.warrantyMonths)}
          />
        </section>

        <section className="px-6 py-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface text-muted">
                <th className="rounded-s-lg px-3 py-2 text-start font-semibold">
                  وصف الخدمة
                </th>
                <th className="px-3 py-2 text-center font-semibold">الكمية</th>
                <th className="rounded-e-lg px-3 py-2 text-end font-semibold">
                  المبلغ
                </th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, i) => (
                <tr key={i} className="border-b border-line last:border-0">
                  <td className="px-3 py-3 text-start text-ink">{item.name}</td>
                  <td className="px-3 py-3 text-center text-ink">
                    {String(item.qty).padStart(2, '0')}
                  </td>
                  <td className="px-3 py-3 text-end font-semibold whitespace-nowrap text-ink">
                    {money(item.price * item.qty)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 space-y-1 border-t border-line pt-4">
            {invoice.discount > 0 && (
              <Line label="الخصم" value={money(invoice.discount)} />
            )}
            <div className="flex justify-between py-1.5">
              <span className="font-bold text-ink">الإجمالي المستحق</span>
              <span
                data-testid="invoice-total"
                className="text-lg font-bold text-brand"
              >
                {money(invoice.total)}
              </span>
            </div>
          </div>
        </section>

        <footer className="bg-surface px-6 py-4 text-center text-xs text-muted">
          <p className="font-bold text-brand">بيوتنا | Buyootna</p>
          <p>منصة تجمع العقار والخدمات والفرص في مكان واحد.</p>
        </footer>
      </article>

      <div className="mt-6 flex gap-3 print:hidden">
        <PrintButton />
      </div>
    </main>
  )
}
