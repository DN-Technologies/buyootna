'use client'

import { useEnglishOn, useLocale, useT } from '@/i18n/client'
import { localePath } from '@/i18n/config'
import { usePathname } from '@/i18n/navigation'

/**
 * The same page in the other language. Shown only while the English site is
 * switched on. A full page load, since the page's language and direction
 * change with it.
 */
export default function LanguageSwitch({
  className,
  onClick,
}: {
  className?: string
  onClick?: () => void
}) {
  const t = useT()
  const locale = useLocale()
  const pathname = usePathname()
  const englishOn = useEnglishOn()
  if (!englishOn) return null

  const other = locale === 'ar' ? 'en' : 'ar'
  const href = localePath(other, pathname)
  return (
    <a
      href={href}
      hrefLang={other}
      lang={other}
      aria-label={t('common.language.switchAria')}
      onClick={(event) => {
        // Keep the filters and the place on the page
        event.currentTarget.href = `${href}${window.location.search}${window.location.hash}`
        onClick?.()
      }}
      className={className}
    >
      {t('common.language.switchLabel')}
    </a>
  )
}
