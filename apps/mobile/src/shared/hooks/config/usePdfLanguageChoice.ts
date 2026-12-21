import { useState } from 'react';

import { t } from '@/shared/i18n';
import {
  type PdfLanguageChoice,
  pdfLanguageChoice,
  savePdfLanguageChoice,
} from '@/shared/i18n/pdfLanguage';
import { showAlert } from '@/shared/utils/alert';

// The languages' own names, so each is found by someone who reads it
// i18n-ok: the language's own name
const ARABIC = 'العربية';
const ENGLISH = 'English';

/**
 * Settings › «لغة الفواتير»: the language of the PDF invoices and
 * statements (owner, 2026-12-21), apart from the app's: the app's own
 * language by default, or always Arabic, or always English. Takes effect on
 * the next PDF, without a restart.
 */
export function usePdfLanguageChoice() {
  const [choice, setChoice] = useState<PdfLanguageChoice>(pdfLanguageChoice);

  const pick = (next: PdfLanguageChoice) => {
    try {
      savePdfLanguageChoice(next);
      setChoice(next);
    } catch {
      showAlert(t('settings.pdfLanguage.failed'), t('common.pleaseTryAgain'));
    }
  };

  const choiceName = (value: PdfLanguageChoice) =>
    value === 'ar' ? ARABIC : value === 'en' ? ENGLISH : t('settings.pdfLanguage.app');

  const choose = () =>
    showAlert(t('settings.pdfLanguage.title'), t('settings.pdfLanguage.notice'), [
      { text: t('settings.pdfLanguage.app'), onPress: () => pick('app') },
      { text: ARABIC, onPress: () => pick('ar') },
      { text: ENGLISH, onPress: () => pick('en') },
      { text: t('common.cancel'), style: 'cancel' },
    ]);

  return {
    choice,
    choose,
    label: t('settings.pdfLanguage.row', { choice: choiceName(choice) }),
  };
}
