'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from 'react'

import { DEFAULT_LOCALE, ENGLISH_COOKIE, type Locale } from './config'
import { term } from './terms'
import { translator } from './translate'

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE)

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale
  children: React.ReactNode
}) {
  return (
    <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
  )
}

export function useLocale(): Locale {
  return useContext(LocaleContext)
}

const noSubscription = () => () => {}
const readEnglishCookie = () =>
  document.cookie.split('; ').some((part) => part === `${ENGLISH_COOKIE}=on`)

/**
 * Whether the English site is switched on (LANDING_ENGLISH=on on the
 * server). The proxy says so in a cookie; the server render never shows the
 * switch, the browser adds it once it has read the cookie.
 */
export function useEnglishOn(): boolean {
  const locale = useLocale()
  const cookie = useSyncExternalStore(
    noSubscription,
    readEnglishCookie,
    () => false,
  )
  return locale === 'en' || cookie
}

/** The translate function for client components. */
export function useT() {
  const locale = useLocale()
  return useMemo(() => translator(locale), [locale])
}

/** term() in the page's language: the English of an Arabic data label. */
export function useTerm() {
  const locale = useLocale()
  return useCallback((arabic: string) => term(locale, arabic), [locale])
}

/**
 * Where text starts on this page, for a left-to-right field (a phone, an
 * email) that should still line up with the page: right in Arabic.
 */
export function useStartAlign(): 'right' | 'left' {
  return useLocale() === 'ar' ? 'right' : 'left'
}
