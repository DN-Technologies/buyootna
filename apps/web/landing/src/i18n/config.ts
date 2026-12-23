/**
 * The site's languages. Arabic keeps the URLs it always had (/properties);
 * English lives under /en (/en/properties). src/proxy.ts maps the Arabic
 * URLs onto the [locale] segment, so a page never sees the difference.
 */
export const LOCALES = ['ar', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'ar'

export function isLocale(value: unknown): value is Locale {
  return value === 'ar' || value === 'en'
}

export function directionOf(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr'
}

/** "/en/properties?x" → "/properties?x"; Arabic paths come back as they are. */
export function stripLocale(path: string): string {
  if (path === '/en') return '/'
  if (
    path.startsWith('/en/') ||
    path.startsWith('/en?') ||
    path.startsWith('/en#')
  )
    return path.slice(3).replace(/^(?=[?#])/, '/')
  return path
}

/**
 * The path of a page in a language. Only site paths ("/…") change: full
 * URLs, tel:, mailto: and "#…" are left alone.
 */
export function localePath(locale: Locale, href: string): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href
  const path = stripLocale(href)
  if (locale === DEFAULT_LOCALE) return path
  if (path === '/') return '/en'
  if (path.startsWith('/?') || path.startsWith('/#'))
    return `/en${path.slice(1)}`
  return `/en${path}`
}

/**
 * Set by src/proxy.ts while the English site is switched on
 * (LANDING_ENGLISH=on), so the static pages can show the language switch
 * without being rendered per request.
 */
export const ENGLISH_COOKIE = 'landing_en'
