import { File, Paths } from 'expo-file-system';

import { type Language, language } from './language';

/**
 * «لغة الفواتير»: the language of the PDF invoices and statements, chosen
 * in Settings apart from the app's own (owner, 2026-12-21). «app» follows
 * the app. Read on every export, so a change needs no restart.
 */
export type PdfLanguageChoice = 'app' | Language;

const FILE_NAME = 'pdf-language';

export function pdfLanguageChoice(): PdfLanguageChoice {
  try {
    const file = new File(Paths.document, FILE_NAME);
    const saved = file.exists ? file.textSync().trim() : '';
    return saved === 'ar' || saved === 'en' ? saved : 'app';
  } catch {
    return 'app';
  }
}

/** Saves the choice. Throws if it can't be written. */
export function savePdfLanguageChoice(next: PdfLanguageChoice): void {
  const file = new File(Paths.document, FILE_NAME);
  if (!file.exists) file.create();
  file.write(next);
}

/** The language the next PDF is made in. */
export function pdfLanguage(): Language {
  const choice = pdfLanguageChoice();
  return choice === 'app' ? language : choice;
}
