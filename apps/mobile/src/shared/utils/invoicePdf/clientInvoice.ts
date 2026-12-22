import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import type { Language } from '@/shared/i18n';
import { pdfLanguage } from '@/shared/i18n/pdfLanguage';
import { BAND_FOOT_JPG, BAND_HEAD_JPG } from '@/shared/utils/invoicePdf/assets.generated';
import { day, document, esc, GOLD, money, NAVY } from '@/shared/utils/invoicePdf/kit';
import { paymentStatusText, pdfServiceName, type PdfT,pdfT } from '@/shared/utils/invoicePdf/pdfText';
import { latinDigits } from '@/shared/utils/latinDigits';

/**
 * A company's invoice to its client (design pages 3 / 5): the company top
 * right, the invoice and the client side by side, the service, then the
 * items between the navy-and-gold bands.
 */

const STYLE = `
  .brand-block .name { font-size: 8.5pt; }
  .brand-block .via { color: ${NAVY}; font-size: 7.4pt; }
  .parties { display: flex; flex-direction: row; margin-top: 34pt; font-size: 9.3pt; line-height: 1.6; }
  .parties > div { flex: 1; text-align: right; }
  .service { margin-top: 20pt; text-align: right; font-size: 9.3pt; line-height: 1.65; color: ${NAVY}; }
  .service b { font-size: 9.8pt; }
  table.items { width: 100%; border-collapse: collapse; font-size: 7.6pt; table-layout: fixed; }
  table.items.head { margin-top: 16pt; background: url(data:image/jpeg;base64,${BAND_HEAD_JPG}) center / 100% 100% no-repeat ${NAVY}; }
  table.items .desc { width: 48%; }
  table.items th { color: #FFFFFF; font-weight: 700; font-size: 9.5pt; padding: 0 16pt; text-align: right; height: 28pt; line-height: 1.2; }
  table.items td { padding: 0 16pt; height: 28.5pt; line-height: 1.2; color: #222222; }
  table.items tbody tr:nth-child(odd) td { background: #FAFAFA; }
  table.items tbody tr:nth-child(even) td { background: #E6E9ED; }
  table.items .qty { text-align: right; width: 28%; }
  /* The amount: the number, then the currency (owner) */
  table.items .amount { text-align: left; font-weight: 700; color: #1F3550; width: 24%; }
  table.items th.amount { color: #FFFFFF; text-align: left; }
  .totals { background: url(data:image/jpeg;base64,${BAND_FOOT_JPG}) center / 100% 100% no-repeat ${NAVY}; color: #FFFFFF; font-weight: 700; font-size: 10pt; line-height: 1.55; padding: 8pt 16pt; display: flex; flex-direction: row; justify-content: space-between; }
  .totals .values { text-align: left; }
  .sign { margin-top: 22pt; text-align: right; font-size: 6.8pt; color: #222222; }
  .sign .name { color: ${NAVY}; font-weight: 700; font-size: 8pt; }
  .gold { color: ${GOLD}; }
`;

const line = (label: string, value: string | null | undefined) =>
  value ? `<div><b>${esc(label)}:</b> ${esc(value)}</div>` : '';

const serviceLine = (label: string, value: string | null | undefined) =>
  value ? `<div>${esc(label)}: <b>${esc(value)}</b></div>` : '';

/** «3 أشهر» / «3 months» from the stored months («3»); other text as typed. */
function warranty(t: PdfT, value: string | null): string | null {
  const text = latinDigits(value?.trim() ?? '');
  if (!text) return null;
  const n = Number(text);
  if (!Number.isFinite(n)) return text;
  return t('pdf.invoice.months', { count: n });
}

/** The invoice in the PDF language (Settings › «لغة الفواتير»). */
export function clientInvoiceHtml(invoice: ServiceInvoice, lng: Language = pdfLanguage()): string {
  const t = pdfT(lng);
  const status = paymentStatusText(
    t,
    invoice.paymentStatus ?? (invoice.paidAt ? 'PAID' : 'PENDING'),
  );

  const rows = invoice.items
    .map(
      (item) => `<tr>
        <td class="desc">${esc(item.name)}</td>
        <td class="qty">${esc(String(item.qty).padStart(2, '0'))}</td>
        <td class="amount">${esc(money(item.price * item.qty, lng))}</td>
      </tr>`,
    )
    .join('');

  const body = `
    <div class="parties">
      <div>
        ${line(t('pdf.invoice.number'), invoice.invoiceNo)}
        ${line(t('pdf.invoice.issueDate'), day(invoice.issueDate, lng))}
        ${line(t('pdf.invoice.dueDate'), day(invoice.dueDate, lng))}
        ${line(t('pdf.invoice.status'), status)}
      </div>
      <div>
        ${line(t('pdf.invoice.clientName'), invoice.clientName)}
        ${line(t('pdf.invoice.clientType'), invoice.clientType)}
        ${line(t('pdf.invoice.location'), invoice.clientLocation)}
        ${line(t('pdf.invoice.clientNo'), invoice.clientNo)}
      </div>
    </div>
    <div class="service">
      ${serviceLine(t('pdf.invoice.mainService'), pdfServiceName(t, invoice.title))}
      ${serviceLine(t('pdf.invoice.project'), invoice.project)}
      ${serviceLine(t('pdf.invoice.warranty'), warranty(t, invoice.warrantyMonths))}
    </div>
    <!-- The header is its own table so its band is one image, not one per cell -->
    <table class="items head"><tr><th class="desc">${esc(t('pdf.invoice.description'))}</th><th class="qty">${esc(t('pdf.invoice.qty'))}</th><th class="amount">${esc(t('pdf.invoice.amount'))}</th></tr></table>
    <table class="items"><tbody>${rows}</tbody></table>
    <div class="totals">
      <div>${invoice.discount > 0 ? `<div>${esc(t('pdf.invoice.discount'))}</div>` : ''}<div>${esc(t('pdf.invoice.totalDue'))}</div></div>
      <div class="values">${invoice.discount > 0 ? `<div>${esc(money(invoice.discount, lng))}</div>` : ''}<div>${esc(money(invoice.total, lng))}</div></div>
    </div>
    <div class="sign">
      <div class="name">${esc(t('pdf.brand'))}</div>
      <div>${esc(t('pdf.invoice.tagline'))}</div>
    </div>
  `;

  const company = invoice.company;
  return document({
    size: 'short',
    brandBlock: `
      <div class="name">${esc(company.name)}</div>
      ${company.specialty ? `<div class="name">${esc(pdfServiceName(t, company.specialty))}</div>` : ''}
      <div class="via">${esc(t('pdf.invoice.issuedVia'))}</div>`,
    pages: [body],
    // The company's own logo (owner); Buyootna's when it has none
    logoUrl: company.logoUrl,
    style: STYLE,
    lng,
  });
}
