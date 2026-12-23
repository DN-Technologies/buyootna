import { locale as rootLocale } from 'next/root-params'

import { DEFAULT_LOCALE, isLocale, type Locale } from './config'
import { term } from './terms'
import { translator, type Translate } from './translate'

/** The page's language, from the [locale] segment, in any server component. */
export async function getLocale(): Promise<Locale> {
  const value = await rootLocale()
  return isLocale(value) ? value : DEFAULT_LOCALE
}

/** The translate function for server components. */
export async function getT(): Promise<Translate> {
  return translator(await getLocale())
}

/** Everything a server component needs to speak the page's language. */
export async function getI18n() {
  const locale = await getLocale()
  return {
    locale,
    t: translator(locale),
    term: (arabic: string) => term(locale, arabic),
  }
}
