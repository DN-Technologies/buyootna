import { t } from '@/shared/i18n';


/**
 * The hint under an upload box. QA: on one line, «الصيغ المدعومة: SVG, JPG,
 * PNG (بحد أقصى 10 ميجا لكل ملف)» wrapped in the middle of the brackets and
 * showed «(ملف» alone on the last line (Arabic, Latin and brackets mixed).
 * The formats, then the size, each on its own line, and no brackets.
 */
export function uploadFormatsHint(formats = 'SVG, JPG, PNG'): string {
  return t('الصيغ المدعومة: {{formats}}\nبحد أقصى 10 ميجا لكل ملف', { formats });
}
