import type { Language } from '@/shared/i18n';
import { day, document, esc, NAVY } from '@/shared/utils/invoicePdf/kit';
import { pdfT } from '@/shared/utils/invoicePdf/pdfText';

/**
 * «كشف تفصيلي» (design pages 1 / 7): title, report dates and number, three
 * navy cards, then the table with a light row per invoice.
 */
export interface StatementOptions {
  title: string;
  titleEn: string;
  // The invoices' dates: «الفترة» runs from the first to the last
  dates: (string | Date | null | undefined)[];
  cards: { label: string; value: string }[];
  columns: string[];
  // One array of cell texts per row (escaped here); the first cell is bold
  rows: string[][];
  now?: Date;
  // The PDF's language: in English the title is English only
  lng?: Language;
}

// Rows per printed page: under the title and cards on the first, under
// the logo only on the rest (fits A4 at the design's row height)
export const FIRST_PAGE_ROWS = 14;
export const MORE_PAGE_ROWS = 24;

/** The rows split into printed pages. */
export function pageRows<T>(rows: T[]): T[][] {
  const pages: T[][] = [rows.slice(0, FIRST_PAGE_ROWS)];
  for (let i = FIRST_PAGE_ROWS; i < rows.length; i += MORE_PAGE_ROWS) {
    pages.push(rows.slice(i, i + MORE_PAGE_ROWS));
  }
  return pages;
}

/** «RPT-2026-00128»: from the time it was made (statements aren't stored). */
export function reportNumber(now: Date): string {
  return `RPT-${now.getFullYear()}-${String(now.getTime() % 100000).padStart(5, '0')}`;
}

const STYLE = `
  .title { margin-top: 22pt; text-align: right; color: ${NAVY}; font-weight: 700; font-size: 12.5pt; line-height: 1.35; }
  .title .en { font-size: 11.5pt; letter-spacing: 0.2pt; }
  .meta { margin-top: 8pt; text-align: right; font-size: 7.8pt; line-height: 1.7; }
  .cards { display: flex; flex-direction: row; gap: 15pt; margin-top: 26pt; }
  .card { flex: 1; background: ${NAVY}; border-radius: 11pt; color: #FFFFFF; text-align: center; padding: 5pt 6pt 6pt; }
  .card .label { font-weight: 700; font-size: 9pt; line-height: 1.4; }
  .card .value { font-weight: 700; font-size: 10.5pt; line-height: 1.35; }
  table.rows { width: 100%; margin-top: 18pt; border-collapse: separate; border-spacing: 0 4.5pt; font-size: 7.2pt; table-layout: auto; }
  table.rows th, table.rows td { white-space: nowrap; }
  table.rows th { color: #8A8A8A; font-weight: 400; text-align: right; padding: 0 5pt 5pt; font-size: 7.6pt; }
  table.rows td { background: #F8F8F8; padding: 5.5pt 5pt; text-align: right; color: #222222; }
  table.rows td:first-child { color: ${NAVY}; font-weight: 700; }
  table.rows td:last-child { font-weight: 700; color: ${NAVY}; }
  table.rows.more { margin-top: 30pt; }
  .foot { margin-top: 18pt; text-align: center; font-size: 6.8pt; color: #333333; }
`;

const metaLine = (label: string, value: string) =>
  `<div><b>${esc(label)}:</b> ${esc(value)}</div>`;

export function statementHtml({
  title,
  titleEn,
  dates,
  cards,
  columns,
  rows,
  now = new Date(),
  lng = 'ar',
}: StatementOptions): string {
  const t = pdfT(lng);
  const times = dates
    .map((d) => (d ? new Date(d).getTime() : NaN))
    .filter((t) => !Number.isNaN(t));
  const period = times.length
    ? `${day(new Date(Math.min(...times)), lng)} – ${day(new Date(Math.max(...times)), lng)}`
    : '';

  const table = (pageCells: string[][], first: boolean) => `
    <table class="rows${first ? '' : ' more'}">
      <thead><tr>${columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${pageCells
        .map((cells) => `<tr>${cells.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody>
    </table>`;
  const foot = `<div class="foot">${esc(t('pdf.statement.foot'))}</div>`;
  const chunks = pageRows(rows);

  const firstPage = `
    <div class="title"><div>${esc(title)}</div>${lng === 'ar' ? `<div class="en">${esc(titleEn)}</div>` : ''}</div>
    <div class="meta">
      ${metaLine(t('pdf.statement.reportDate'), day(now, lng))}
      ${period ? metaLine(t('pdf.statement.period'), period) : ''}
      ${metaLine(t('pdf.statement.reportNo'), reportNumber(now))}
    </div>
    <div class="cards">
      ${cards
        .map(
          (c) =>
            `<div class="card"><div class="label">${esc(c.label)}</div><div class="value">${esc(c.value)}</div></div>`,
        )
        .join('')}
    </div>
    ${table(chunks[0], true)}
    ${chunks.length === 1 ? foot : ''}
  `;
  const pages = [
    firstPage,
    ...chunks
      .slice(1)
      .map((cells, i) => `${table(cells, false)}${i === chunks.length - 2 ? foot : ''}`),
  ];

  return document({
    size: 'a4',
    brandBlock: `<div class="name">${esc(t('pdf.brand'))}</div><div class="muted">${esc(t('pdf.statement.platform'))}</div>`,
    pages,
    style: STYLE,
    lng,
  });
}
