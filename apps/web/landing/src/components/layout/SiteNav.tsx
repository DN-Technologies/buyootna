'use client'

import { Menu, MessageSquare, User, X } from 'lucide-react'
import Image from 'next/image'
import { useCallback, useState } from 'react'

import GuestDrawer from '@/components/layout/GuestDrawer'
import LanguageSwitch from '@/components/layout/LanguageSwitch'
import {
  ACTIONS,
  AccountMenu,
  ActionsMenu,
  GuestNotifications,
} from '@/components/layout/NavPopovers'
import AccountAction from '@/components/ui/AccountAction'
import { useT } from '@/i18n/client'
import { Link, usePathname } from '@/i18n/navigation'
import { useSession } from '@/lib/session'
import { LOGIN_PATH } from '@/lib/siteLinks'

const LINKS = [
  { href: '/', label: 'layout.nav.home' },
  { href: '/properties', label: 'layout.nav.properties' },
  { href: '/companies', label: 'layout.nav.companies' },
  { href: '/offices', label: 'layout.nav.offices' },
  { href: '/activity', label: 'layout.nav.activity' },
]

/** The rounded top bar: logo, sections, actions menu and account icons. */
export default function SiteNav() {
  const t = useT()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const { signedIn, name } = useSession()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  return (
    <header className="relative z-20 mx-auto w-full max-w-7xl px-5">
      <div className="flex h-16 items-center justify-between rounded-[64px] bg-[rgba(249,251,252,0.6)] px-5 backdrop-blur-[2px] md:h-20 md:px-8">
        <Link href="/" aria-label={t('common.homeLabel')} className="shrink-0">
          <Image
            src="/landing/logo-mark.png"
            alt={t('common.brand')}
            width={40}
            height={40}
            priority
          />
        </Link>

        <nav
          aria-label={t('layout.nav.sections')}
          className="hidden items-center gap-4 lg:flex"
        >
          {LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={`flex h-11.5 items-center px-3.5 text-base transition hover:text-brand ${
                isActive(link.href)
                  ? 'font-bold text-brand'
                  : 'font-medium text-ink'
              }`}
            >
              {t(link.label)}
            </Link>
          ))}
          <ActionsMenu />
        </nav>

        <div className="flex items-center gap-0.5">
          <LanguageSwitch className="hidden h-10 items-center rounded-xl px-2.5 text-sm font-bold text-ink transition hover:bg-white/70 sm:flex" />
          <GuestNotifications />
          <Link
            href="/chats"
            aria-label={t('layout.nav.chats')}
            className="hidden h-10 w-10 items-center justify-center rounded-xl text-ink transition hover:bg-white/70 sm:flex"
          >
            <MessageSquare className="h-4.5 w-4.5" strokeWidth={1.5} />
          </Link>
          {signedIn ? (
            <AccountMenu name={name} />
          ) : (
            <button
              type="button"
              aria-label={t('common.myAccount')}
              aria-haspopup="dialog"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
              className="hidden h-10 w-10 items-center justify-center rounded-xl text-ink transition hover:bg-white/70 sm:flex"
            >
              <User className="h-4.5 w-4.5" strokeWidth={1.5} />
            </button>
          )}
          <button
            type="button"
            aria-label={t(
              menuOpen ? 'layout.nav.closeMenu' : 'layout.nav.openMenu',
            )}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-ink lg:hidden"
          >
            {menuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label={t('layout.nav.menu')}
          className="absolute inset-x-5 top-full mt-2 flex flex-col rounded-2xl border border-line bg-white p-2 shadow-lg lg:hidden"
        >
          {LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className={`rounded-xl px-4 py-3 text-base ${
                isActive(link.href)
                  ? 'bg-tag font-bold text-brand'
                  : 'font-medium text-ink'
              }`}
            >
              {t(link.label)}
            </Link>
          ))}
          <div className="my-1 h-px bg-line" />
          {ACTIONS.map((action) => (
            <AccountAction
              key={action.label}
              href={action.href}
              onBeforeOpen={() => setMenuOpen(false)}
              className="rounded-xl px-4 py-3 text-start text-base font-medium text-ink"
            >
              {t(action.label)}
            </AccountAction>
          ))}
          {!signedIn && (
            <Link
              href={LOGIN_PATH}
              className="mt-1 flex h-12 items-center justify-center rounded-full bg-brand text-sm font-bold text-white"
            >
              {t('common.signIn')}
            </Link>
          )}
          <LanguageSwitch
            onClick={() => setMenuOpen(false)}
            className="mt-1 flex h-12 items-center justify-center rounded-xl text-sm font-bold text-brand"
          />
        </nav>
      )}

      <GuestDrawer open={drawerOpen} onClose={closeDrawer} />
    </header>
  )
}
