import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { getT } from '@/i18n/server'
import type { Translate } from '@/i18n/translate'
import { getPublicInvoice, type PublicInvoice } from '@/lib/data'
import { formatNumber } from '@/lib/format'

import PrintButton from './PrintButton'

interface PageProps {
  params: Promise<{ token: string }>
}

// Personal: never in search results, never shown as a link preview
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return {
    title: t('meta.invoice'),
    robots: { index: false, follow: false, nocache: true },
  }
}

/** "5 مايو 2026", in Kuwait time and English digits (as in the app). */
function day(iso: string | null, t: Translate): string | null {
  if (!iso) return null
  const d = new Date(new Date(iso).getTime() + 3 * 3_600_000)
  const month = t(`invoice.months.m${d.getUTCMonth() + 1}`)
  return `${d.getUTCDate()} ${month} ${d.getUTCFullYear()}`
}

/** "1,300.000 د.ك" — the number first (owner). */
const money = (value: number, t: Translate) =>
  t('property.money', { value: formatNumber(Number(value.toFixed(3))) })

function warranty(value: string | null, t: Translate): string | null {
  const text = value?.trim()
  if (!text) return null
  const n = Number(text)
  if (!Number.isFinite(n)) return text
  if (n === 1) return t('invoice.warrantyOne')
  if (n === 2) return t('invoice.warrantyTwo')
  return t(n >= 3 && n <= 10 ? 'invoice.warrantyFew' : 'invoice.warrantyMany', {
    n,
  })
}

const STATUS_TONES: Record<PublicInvoice['paymentStatus'], string> = {
  PAID: 'bg-[#E1EFEC] text-[#15A72B]',
  PENDING: 'bg-[#FFF5BA] text-[#B97500]',
  OVERDUE: 'bg-[#FDECEC] text-[#9C1E28]',
  CANCELLED: 'bg-[#FDECEC] text-[#9C1E28]',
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

  const t = await getT()
  const status = {
    label: t(`invoice.status.${invoice.paymentStatus}`),
    tone: STATUS_TONES[invoice.paymentStatus],
  }
  const company = invoice.company

  return (
    <main className="mx-auto w-full max-w-180 px-4 py-8 print:py-0">
      {invoice.paymentStatus === 'CANCELLED' && (
        <p
          data-testid="invoice-cancelled"
          className="mb-4 rounded-lg bg-[#FDECEC] py-3 text-center font-bold text-[#9C1E28]"
        >
          {t('invoice.cancelled')}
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
            <p className="text-xs text-white/70">{t('invoice.issuedVia')}</p>
          </div>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${status.tone}`}
          >
            {status.label}
          </span>
        </header>

        <section className="grid gap-x-8 border-b border-line px-6 py-5 md:grid-cols-2">
          <div>
            <Line label={t('invoice.number')} value={invoice.invoiceNo} />
            <Line
              label={t('invoice.issued')}
              value={day(invoice.issueDate, t)}
            />
            <Line label={t('invoice.due')} value={day(invoice.dueDate, t)} />
            <Line label={t('invoice.paid')} value={day(invoice.paidAt, t)} />
          </div>
          <div>
            <Line label={t('invoice.client')} value={invoice.clientName} />
            <Line label={t('invoice.clientType')} value={invoice.clientType} />
            <Line
              label={t('invoice.location')}
              value={invoice.clientLocation}
            />
            <Line label={t('invoice.clientNo')} value={invoice.clientNo} />
          </div>
        </section>

        <section className="border-b border-line px-6 py-4">
          <Line label={t('invoice.service')} value={invoice.title} />
          <Line label={t('invoice.project')} value={invoice.project} />
          <Line
            label={t('invoice.warranty')}
            value={warranty(invoice.warrantyMonths, t)}
          />
        </section>

        <section className="px-6 py-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface text-muted">
                <th className="rounded-s-lg px-3 py-2 text-start font-semibold">
                  {t('invoice.item')}
                </th>
                <th className="px-3 py-2 text-center font-semibold">
                  {t('invoice.qty')}
                </th>
                <th className="rounded-e-lg px-3 py-2 text-end font-semibold">
                  {t('invoice.amount')}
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
                    {money(item.price * item.qty, t)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 space-y-1 border-t border-line pt-4">
            {invoice.discount > 0 && (
              <Line
                label={t('invoice.discount')}
                value={money(invoice.discount, t)}
              />
            )}
            <div className="flex justify-between py-1.5">
              <span className="font-bold text-ink">{t('invoice.total')}</span>
              <span
                data-testid="invoice-total"
                className="text-lg font-bold text-brand"
              >
                {money(invoice.total, t)}
              </span>
            </div>
          </div>
        </section>

        <footer className="bg-surface px-6 py-4 text-center text-xs text-muted">
          <p className="font-bold text-brand">{t('invoice.brand')}</p>
          <p>{t('invoice.tagline')}</p>
        </footer>
      </article>

      <div className="mt-6 flex gap-3 print:hidden">
        <PrintButton />
      </div>
    </main>
  )
}
