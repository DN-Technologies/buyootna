import type { Metadata } from 'next'

import { LocaleProvider } from '@/i18n/client'
import { directionOf, isLocale, LOCALES, type Locale } from '@/i18n/config'
import { translator } from '@/i18n/translate'
import '../globals.css'

// Arabic and English are the only languages; anything else is a 404
export const dynamicParams = false

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

const localeOf = (value: string): Locale => (isLocale(value) ? value : 'ar')

export async function generateMetadata({
  params,
}: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const t = translator(localeOf((await params).locale))
  return {
    title: t('meta.title'),
    description: t('meta.description'),
    icons: {
      icon: '/favicon.ico',
      shortcut: '/favicon.png',
      apple: '/apple-touch-icon.png',
    },
  }
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<'/[locale]'>) {
  const locale = localeOf((await params).locale)
  return (
    <html
      lang={locale}
      dir={directionOf(locale)}
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <body
        className="min-h-full flex flex-col font-sans"
        suppressHydrationWarning
      >
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  )
}
