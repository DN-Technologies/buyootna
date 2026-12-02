import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import { BAND_FOOT_JPG, BAND_HEAD_JPG } from '@/shared/utils/invoicePdf/assets.generated';
import { day, document, esc, GOLD, money, NAVY } from '@/shared/utils/invoicePdf/kit';
import { latinDigits } from '@/shared/utils/latinDigits';

/**
 * A company's invoice to its client (design pages 3 / 5): the company top
 * right, the invoice and the client side by side, the service, then the
 * items between the navy-and-gold bands.
 */

const STATUS = {
  PAID: 'مدفوعة',
  OVERDUE: 'متأخرة',
  PENDING: 'بانتظار الدفع',
  CANCELLED: 'ملغاة',
} as const;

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
  /* «4,500.000 د.ك»: the number, then د.ك (owner) */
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

/** «3 أشهر» from the stored months («3»); other text as typed. */
function warranty(value: string | null): string | null {
  const text = latinDigits(value?.trim() ?? '');
  if (!text) return null;
  const n = Number(text);
  if (!Number.isFinite(n)) return text;
  if (n === 1) return 'شهر واحد';
  if (n === 2) return 'شهران';
  return n >= 3 && n <= 10 ? `${n} أشهر` : `${n} شهراً`;
}

export function clientInvoiceHtml(invoice: ServiceInvoice): string {
  const status =
    STATUS[invoice.paymentStatus ?? (invoice.paidAt ? 'PAID' : 'PENDING')];

  const rows = invoice.items
    .map(
      (item) => `<tr>
        <td class="desc">${esc(item.name)}</td>
        <td class="qty">${esc(String(item.qty).padStart(2, '0'))}</td>
        <td class="amount">${esc(money(item.price * item.qty))}</td>
      </tr>`,
    )
    .join('');

  const body = `
    <div class="parties">
      <div>
        ${line('رقم الفاتورة', invoice.invoiceNo)}
        ${line('تاريخ الإصدار', day(invoice.issueDate))}
        ${line('تاريخ الاستحقاق', day(invoice.dueDate))}
        ${line('حالة الفاتورة', status)}
      </div>
      <div>
        ${line('اسم العميل', invoice.clientName)}
        ${line('نوع العميل', invoice.clientType)}
        ${line('الموقع', invoice.clientLocation)}
        ${line('رقم العميل', invoice.clientNo)}
      </div>
    </div>
    <div class="service">
      ${serviceLine('الخدمة الرئيسية', invoice.title)}
      ${serviceLine('المشروع', invoice.project)}
      ${serviceLine('مدة كفالة الخدمة', warranty(invoice.warrantyMonths))}
    </div>
    <!-- The header is its own table so its band is one image, not one per cell -->
    <table class="items head"><tr><th class="desc">وصف الخدمة</th><th class="qty">الكمية</th><th class="amount">المبلغ</th></tr></table>
    <table class="items"><tbody>${rows}</tbody></table>
    <div class="totals">
      <div>${invoice.discount > 0 ? '<div>الخصم</div>' : ''}<div>الإجمالي المستحق</div></div>
      <div class="values">${invoice.discount > 0 ? `<div>${esc(money(invoice.discount))}</div>` : ''}<div>${esc(money(invoice.total))}</div></div>
    </div>
    <div class="sign">
      <div class="name">بيوتنا | Buyootna</div>
      <div>منصة تجمع العقار والخدمات والفرص في مكان واحد.</div>
    </div>
  `;

  const company = invoice.company;
  return document({
    size: 'short',
    brandBlock: `
      <div class="name">${esc(company.name)}</div>
      ${company.specialty ? `<div class="name">${esc(company.specialty)}</div>` : ''}
      <div class="via">تم إصدار الفاتورة عبر منصة بيوتنا | Buyootna</div>`,
    pages: [body],
    // The company's own logo (owner); Buyootna's when it has none
    logoUrl: company.logoUrl,
    style: STYLE,
  });
}
