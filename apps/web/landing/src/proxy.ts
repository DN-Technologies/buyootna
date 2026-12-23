import { NextResponse, type NextRequest } from 'next/server'

import { ENGLISH_COOKIE, localePath, stripLocale } from '@/i18n/config'
import { SITE_URL } from '@/lib/siteLinks'

/**
 * Languages in the URL. The pages live under app/[locale]:
 * - Arabic keeps the URLs it always had: /properties is served from
 *   /ar/properties, and /ar/... typed in goes back to the plain URL.
 * - English is /en/..., served only while LANDING_ENGLISH=on (the dev
 *   server). Without it /en/... is a 404, as it always was, so production
 *   stays Arabic-only.
 * /.well-known/*, /_next, files and next.config.ts's redirects never come
 * through here (redirects run first).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const englishOn = process.env.LANDING_ENGLISH === 'on'

  if (pathname === '/ar' || pathname.startsWith('/ar/')) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.slice(3) || '/'
    return NextResponse.redirect(url)
  }

  const isEnglish = pathname === '/en' || pathname.startsWith('/en/')
  let response: NextResponse
  if (isEnglish && englishOn) {
    response = NextResponse.next()
  } else {
    // An Arabic page; and /en/... while English is off lands on a path no
    // Arabic page has (/ar/en/...), which is the site's 404
    const url = request.nextUrl.clone()
    url.pathname = `/ar${pathname === '/' ? '' : pathname}`
    response = NextResponse.rewrite(url)
  }

  if (englishOn) {
    // Search engines: the same page in the other language
    const path = stripLocale(pathname)
    const ar = `${SITE_URL}${path === '/' ? '' : path}`
    const en = `${SITE_URL}${localePath('en', path)}`
    response.headers.set(
      'Link',
      [
        `<${ar}>; rel="alternate"; hreflang="ar"`,
        `<${en}>; rel="alternate"; hreflang="en"`,
        `<${ar}>; rel="alternate"; hreflang="x-default"`,
      ].join(', '),
    )
    if (request.cookies.get(ENGLISH_COOKIE)?.value !== 'on') {
      response.cookies.set(ENGLISH_COOKIE, 'on', { path: '/', sameSite: 'lax' })
    }
  } else if (request.cookies.has(ENGLISH_COOKIE)) {
    response.cookies.delete(ENGLISH_COOKIE)
  }
  return response
}

export const config = {
  // Pages only: not Next's own files, /.well-known (the app links), an
  // API route or a file with an extension (images, favicon)
  matcher: ['/((?!_next/|\\.well-known/|api/|.*\\.[^/]*$).*)'],
}
