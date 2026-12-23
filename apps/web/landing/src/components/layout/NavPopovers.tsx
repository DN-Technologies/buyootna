'use client'

import { Bell, ChevronDown } from 'lucide-react'
import Image from 'next/image'
import { useCallback, useRef, useState } from 'react'

import AccountAction from '@/components/ui/AccountAction'
import InitialTile from '@/components/ui/InitialTile'
import { useT } from '@/i18n/client'
import { Link } from '@/i18n/navigation'
import { signOut } from '@/lib/auth'
import { LOGIN_PATH } from '@/lib/siteLinks'
import { useDismiss } from '@/lib/useDismiss'

const PANEL_SHADOW =
  'shadow-[0_8px_24px_rgba(33,37,41,0.16),0_0_1px_rgba(33,37,41,0.2)]'

// "Actions": what an account can do. A visitor gets the sign-in dialog;
// an account goes to the form
export const ACTIONS = [
  {
    label: 'layout.nav.addAd',
    href: '/ads/new',
    icon: '/landing/action-add.svg',
    width: 18.67,
    height: 18.67,
  },
  {
    label: 'layout.nav.addAlert',
    href: '/alerts/new',
    icon: '/landing/action-alert.svg',
    width: 15.81,
    height: 16.1,
  },
  {
    label: 'layout.nav.requestQuote',
    href: '/quotes/new',
    icon: '/landing/action-quote.svg',
    width: 14.58,
    height: 16.1,
  },
]

/** The "Actions" entry of the nav and the menu it opens. */
export function ActionsMenu() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(container, open, close)

  return (
    <div ref={container} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
        className="flex h-11.5 items-center gap-2 px-3.5 text-base font-medium text-ink transition hover:text-brand"
      >
        {t('layout.nav.actions')}
        <ChevronDown
          className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute top-full start-0 z-30 mt-1 flex flex-col gap-1.5 rounded-md bg-white px-2.5 py-3 ${PANEL_SHADOW}`}
        >
          {ACTIONS.map((action) => (
            <AccountAction
              key={action.label}
              role="menuitem"
              href={action.href}
              onBeforeOpen={close}
              className="flex h-10 w-43 items-center gap-2 rounded-xl px-2 text-sm font-medium whitespace-nowrap text-ink transition hover:bg-surface"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-tag">
                <Image
                  src={action.icon}
                  alt=""
                  width={action.width}
                  height={action.height}
                />
              </span>
              {t(action.label)}
            </AccountAction>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * The bell. A visitor who isn't signed in has no notifications, so it opens
 * an invitation to sign in instead of a list.
 */
export function GuestNotifications() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(container, open, close)

  return (
    <div ref={container} className="relative hidden sm:block">
      <button
        type="button"
        aria-label={t('layout.nav.notificationsAria')}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
        className="flex h-10 w-10 items-center justify-center rounded-xl text-ink transition hover:bg-white/70"
      >
        <Bell className="h-4.5 w-4.5" strokeWidth={1.5} />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={t('layout.nav.notifications')}
          className={`absolute top-full end-0 z-30 mt-2 w-90.25 max-w-[calc(100vw-40px)] rounded-lg bg-white ${PANEL_SHADOW}`}
        >
          <h2 className="border-b border-[#ECEEEF] px-6 py-4 text-base font-bold text-ink">
            {t('layout.nav.notifications')}
          </h2>
          <div className="flex flex-col items-center px-6 pt-8 pb-10 text-center">
            <div className="relative flex flex-col items-center gap-1">
              <Image
                src="/landing/bell-large.svg"
                alt=""
                width={39.1}
                height={41.1}
              />
              <Image
                src="/landing/bell-shadow.svg"
                alt=""
                width={39.9}
                height={3.12}
              />
              <span className="absolute -top-0.5 end-0 flex h-3 w-3 items-center justify-center rounded-full bg-[#9C1E28] text-[8px] leading-none font-bold text-white">
                0
              </span>
            </div>
            <p className="mt-5 text-base font-bold text-ink">
              {t('layout.nav.stayUpdated')}
            </p>
            <p className="mt-2 text-sm font-medium text-muted">
              {t('layout.nav.stayUpdatedText')}
            </p>
            <Link
              href={LOGIN_PATH}
              className="mt-4 flex h-10 w-full max-w-66.25 items-center justify-center rounded-[20px] bg-brand text-sm font-bold text-white transition hover:bg-brand-dark"
            >
              {t('common.signInShort')}
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

/** A signed-in account's avatar, opening its name and the way out. */
export function AccountMenu({ name }: { name: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(container, open, close)

  return (
    <div ref={container} className="relative hidden sm:block">
      <button
        type="button"
        aria-label={t('common.myAccount')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex h-10 w-10 items-center justify-center"
      >
        <InitialTile
          name={name || t('common.initialFallback')}
          size={36}
          className="rounded-full"
        />
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute top-full end-0 z-30 mt-2 flex w-56 flex-col gap-1 rounded-lg bg-white px-2.5 py-3 ${PANEL_SHADOW}`}
        >
          <p className="truncate px-2 pb-2 text-sm font-bold text-ink">
            {name || t('common.myAccount')}
          </p>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              signOut()
              close()
            }}
            className="flex h-10 items-center rounded-xl px-2 text-sm font-medium text-[#9C1E28] transition hover:bg-surface"
          >
            {t('common.signOut')}
          </button>
        </div>
      )}
    </div>
  )
}
