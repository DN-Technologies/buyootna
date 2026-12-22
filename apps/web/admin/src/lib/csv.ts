/**
 * One CSV cell, quoted, and safe to open in Excel or Google Sheets: text
 * starting with = + - @ (or a tab / carriage return) would run as a
 * formula, so it gets a leading ' and opens as plain text. Plain numbers
 * and phone numbers stay as they are. Same rule as the API's csv-cell.ts.
 */
const FORMULA_START = /^[=+\-@\t\r]/
const PLAIN_NUMBER = /^[+-]?\d[\d\s.,]*$/

export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""'
  const text = String(value)
  const safe = FORMULA_START.test(text) && !PLAIN_NUMBER.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

export function csvRow(values: (string | number | null | undefined)[]): string {
  return values.map(csvCell).join(',')
}

/** The server's message for a refused export (the response is a Blob there). */
export async function exportErrorMessage(err: unknown, fallback: string): Promise<string> {
  const data = (err as { response?: { data?: unknown } })?.response?.data
  try {
    const body = data instanceof Blob ? JSON.parse(await data.text()) : data
    const message = (body as { message?: unknown })?.message
    if (typeof message === 'string' && message) return message
  } catch {
    // not JSON
  }
  return fallback
}
