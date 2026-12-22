import type { AppLanguage } from '../i18n/app-language';
import { apiText } from '../i18n/api-text';

/**
 * The API's own Arabic texts in `lng`, looked up in src/i18n (email.json and
 * the rest); in Arabic, as written. Names and typed text pass through.
 */
export function textIn(lng: AppLanguage): (arabic: string) => string {
  if (lng !== 'en') return (arabic) => arabic;
  const text = apiText();
  return (arabic) => text.toEnglish(arabic);
}

/** An Arabic (right-to-left) email laid out left to right for English. */
export function emailLayout(html: string, lng: AppLanguage): string {
  if (lng !== 'en') return html;
  return html
    .replace('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">')
    .replace(/direction: rtl;/g, 'direction: ltr;')
    .replace(/text-align: right;/g, 'text-align: left;');
}
