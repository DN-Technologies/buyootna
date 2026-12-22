/**
 * One CSV cell, quoted, and safe to open in Excel or Google Sheets: text
 * starting with = + - @ (or a tab / carriage return) would run as a
 * formula, so it gets a leading ' and opens as plain text. Plain numbers
 * and phone numbers (+96599990000, -5) can't be formulas and stay as they
 * are.
 */
const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^[+-]?\d[\d\s.,]*$/;

export function safeCsvText(
  value: string | number | boolean | null | undefined,
): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return FORMULA_START.test(text) && !PLAIN_NUMBER.test(text)
    ? `'${text}`
    : text;
}

export function csvCell(
  value: string | number | boolean | null | undefined,
): string {
  return `"${safeCsvText(value).replace(/"/g, '""')}"`;
}

/** A synchronous export never carries more rows than this (Super Admin plan P0-6). */
export const EXPORT_MAX_ROWS = 5000;
