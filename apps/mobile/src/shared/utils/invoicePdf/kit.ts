import type { Language } from '@/shared/i18n';
import {
  CAIRO_400_TTF,
  CAIRO_700_TTF,
  LOGO_PNG,
  PATTERN_JPG,
} from '@/shared/utils/invoicePdf/assets.generated';
import { type PdfT,pdfT } from '@/shared/utils/invoicePdf/pdfText';
import { latinDigits } from '@/shared/utils/latinDigits';

/**
 * The «BUYOOTNA IVC1» invoice design (owner, Illustrator): an A4 billing
 * statement and a shorter client invoice, both with the Buyootna logo top
 * left, a header block top right and the faint logo pattern along the
 * bottom. Sizes are the design's, in points.
 */
export const PAGE = {
  a4: { width: 595, height: 842 },
  short: { width: 595, height: 664 },
} as const;
export type PageSize = keyof typeof PAGE;

export const NAVY = '#3A5C7D';
export const INK = '#111111';
export const MUTED = '#6B6A6A';
export const GOLD = '#C9A46A';

// Values come from users (names, services): never raw into HTML; and in
// English digits, also when they were typed on an Arabic keyboard (١٥)
export const esc = (value: unknown) =>
  latinDigits(String(value ?? ''))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** «600.000 د.ك» / «600.000 KWD»: three decimals (fils), Latin digits, as in the design. */
export function money(value: number, lng: Language = 'ar'): string {
  const n = Number.isFinite(value) ? value : 0;
  const t = pdfT(lng);
  return t('pdf.kwd', {
    amount: n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
  });
}

const months = (t: PdfT) => [
  t('time.month.january'),
  t('time.month.february'),
  t('time.month.march'),
  t('time.month.april'),
  t('time.month.may'),
  t('time.month.june'),
  t('time.month.july'),
  t('time.month.august'),
  t('time.month.september'),
  t('time.month.october'),
  t('time.month.november'),
  t('time.month.december'),
];

/**
 * «29 نوفمبر 2026» with Latin digits, as in the design. Built by hand: the
 * phone's engine ignores «-u-nu-latn» and printed ٢٩ (real PDF, iOS).
 */
export function day(value: string | Date | null | undefined, lng: Language = 'ar'): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const month = months(pdfT(lng))[date.getMonth()];
  return `${String(date.getDate()).padStart(2, '0')} ${month} ${date.getFullYear()}`;
}

/**
 * The design is right-to-left; an English PDF is its mirror: «right» and
 * «left» swap in the styles, so headers, columns and amounts keep their
 * places from the reading side.
 */
export function mirrored(css: string, lng: Language): string {
  if (lng === 'ar') return css;
  return css
    .replace(/\b(right|left)\b/g, (side) => (side === 'right' ? '@@L' : '@@R'))
    .replace(/@@L/g, 'left')
    .replace(/@@R/g, 'right')
    .replace(/direction: rtl/g, 'direction: ltr');
}

const BASE_STYLE = `
  @font-face { font-family: 'Cairo'; font-weight: 400; src: url(data:font/ttf;base64,${CAIRO_400_TTF}) format('truetype'); }
  @font-face { font-family: 'Cairo'; font-weight: 700; src: url(data:font/ttf;base64,${CAIRO_700_TTF}) format('truetype'); }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; }
  body { font-family: 'Cairo', sans-serif; direction: rtl; color: ${INK}; font-size: 9pt; line-height: 1.55; }
  b, .b { font-weight: 700; }
  .navy { color: ${NAVY}; }
  .muted { color: ${MUTED}; }
  /* Each printed page is its own box, so the pattern sits at its bottom
     (a fixed element stayed on the first screen in iOS printing) */
  .page { position: relative; overflow: hidden; page-break-after: always; break-after: page; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .pattern { position: absolute; left: 0; right: 0; bottom: 0; height: 262pt; z-index: 0;
    background: url(data:image/jpeg;base64,${PATTERN_JPG}) bottom center / 100% auto no-repeat; }
  .sheet { position: relative; z-index: 1; padding: 30pt 46pt 0; }
  .top { display: flex; flex-direction: row; justify-content: space-between; align-items: flex-start; }
  .brand-block { text-align: right; font-size: 7.5pt; line-height: 1.45; padding-top: 6pt; }
  .brand-block .name { color: ${NAVY}; font-weight: 700; font-size: 8pt; }
  .logo { width: 148pt; height: auto; display: block; }
  /* A company's own logo (its client invoices): kept whole, at most the
     Buyootna logo's box */
  .logo.own { width: auto; max-width: 148pt; height: 46pt; object-fit: contain; }
  tr { page-break-inside: avoid; }
`;

interface DocumentOptions {
  size: PageSize;
  // Top right: who the document is from
  brandBlock: string;
  // One HTML body per printed page (under the logo and header block)
  pages: string[];
  // Top left: another logo (a company's, on its client invoice) instead
  // of Buyootna's
  logoUrl?: string | null;
  style?: string;
  lng?: Language;
}

/** Printable pages in the design: fonts, logo, header block, pattern on each. */
export function document({
  size,
  brandBlock,
  pages,
  logoUrl,
  style = '',
  lng = 'ar',
}: DocumentOptions): string {
  const logo = logoUrl
    ? `<img class="logo own" src="${esc(logoUrl)}" />`
    : `<img class="logo" src="data:image/png;base64,${LOGO_PNG}" />`;
  const { width, height } = PAGE[size];
  // A hair under the page, so rounding never spills a blank page
  const pageStyle = `width: ${width}pt; height: ${height - 1}pt;`;
  return `<!DOCTYPE html>
<html dir="${lng === 'ar' ? 'rtl' : 'ltr'}" lang="${lng}"><head><meta charset="utf-8" />
<style>
  @page { size: ${width}pt ${height}pt; margin: 0; }
  ${mirrored(BASE_STYLE, lng)}
  ${mirrored(style, lng)}
</style></head>
<body>${pages
    .map(
      (body) => `
  <section class="page" style="${pageStyle}">
    <div class="pattern"></div>
    <div class="sheet">
      <div class="top">
        <div class="brand-block">${brandBlock}</div>
        ${logo}
      </div>
      ${body}
    </div>
  </section>`,
    )
    .join('')}
</body></html>`;
}
