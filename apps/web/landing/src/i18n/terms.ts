import type { Locale } from './config'
import EN_TERMS from './terms/en.json'

const EN: Record<string, string> = EN_TERMS

// What joins several terms in one label: "الفروانية - الرقعي",
// "تشطيب • تصميم داخلي", "حولي، السالمية"
const SEPARATORS = /(\s+-\s+|\s*•\s*|\s*،\s*)/

/**
 * The English of an Arabic data label (an area, a category, a specialty):
 * term('en', 'السالمية') → "Salmiya", term('en', 'الفروانية - الرقعي') →
 * "Farwaniya - Riggae". Arabic, and anything the list doesn't know, come
 * back unchanged. Only for display: the API still gets the Arabic.
 */
export function term(locale: Locale, arabic: string): string {
  if (locale === 'ar' || !arabic) return arabic
  const whole = EN[arabic.trim()]
  if (whole) return whole
  return arabic
    .split(SEPARATORS)
    .map((part, index) => {
      if (index % 2 === 1) return part.includes('،') ? ', ' : part
      return EN[part.trim()] ?? part
    })
    .join('')
}
