'use client'

import NextLink from 'next/link'
import {
  usePathname as useNextPathname,
  useRouter as useNextRouter,
} from 'next/navigation'
import { type ComponentProps, useMemo } from 'react'

import { localePath, stripLocale } from './config'
import { useLocale } from './client'

type LinkProps = ComponentProps<typeof NextLink>

/** next/link that keeps the visitor in their language. */
export default function Link({ href, ...props }: LinkProps) {
  const locale = useLocale()
  const target = typeof href === 'string' ? localePath(locale, href) : href
  return <NextLink href={target} {...props} />
}

export { Link }

/** The page's path without the language: "/properties" on /en/properties. */
export function usePathname(): string {
  return stripLocale(useNextPathname() ?? '/')
}

/** next/navigation's router, with push/replace kept in the visitor's language. */
export function useRouter() {
  const router = useNextRouter()
  const locale = useLocale()
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) =>
        router.push(localePath(locale, href), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        router.replace(localePath(locale, href), options),
      prefetch: (href: string) => router.prefetch(localePath(locale, href)),
    }),
    [router, locale],
  )
}
