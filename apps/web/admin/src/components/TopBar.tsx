'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import Link from 'next/link'
import { useState } from 'react'
import { LogOut, Menu, ShieldCheck, X } from 'lucide-react'
import type { StoredUser } from '@/lib/auth'

interface TopBarProps {
  user: StoredUser | null
  mobileMenuOpen: boolean
  onToggleMobileMenu: () => void
  onLogout: () => void
}

/**
 * The admin's top bar, as Figma 2321:591 (users list 5634:68343): a global
 * search on the right; on the left the notification bell, chat, a divider and
 * the signed-in admin (photo, name, role) with its menu.
 *
 * Search, chat and the unread dot have no backend yet (tracker D9, phase 2):
 * the search field takes text but doesn't search, chat does nothing, and the
 * bell opens the notifications page without a dot.
 */
export default function TopBar({
  user,
  mobileMenuOpen,
  onToggleMobileMenu,
  onLogout,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')

  const name = user?.name || user?.email || user?.phone || 'مشرف'
  const avatarUrl = typeof user?.avatarUrl === 'string' ? user.avatarUrl : null

  return (
    <header
      className="h-17.5 bg-white border-b border-[#ECECEC] flex items-center justify-between gap-6 px-8 shrink-0 z-30"
      dir="rtl"
    >
      {/* Right (RTL): mobile menu toggle, then the search (Figma 2333:5461) */}
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <button
          onClick={onToggleMobileMenu}
          className="md:hidden p-1.5 rounded-lg text-[#6B6A6A] hover:bg-[#F8F9FA] transition"
          aria-label="القائمة"
        >
          {mobileMenuOpen ? (
            <X className="w-6 h-6" />
          ) : (
            <Menu className="w-6 h-6" />
          )}
        </button>

        <label className="hidden sm:flex w-107 max-w-full bg-white border border-[#ECECEC] rounded-[64px] px-3 py-2 items-center gap-1.5 focus-within:border-gray-400 transition-colors">
          <img
            src="/icons/topbar-search.svg"
            alt=""
            width={20}
            height={20}
            className="shrink-0"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن ما ترغب به..."
            aria-label="بحث"
            className="w-full bg-transparent border-0 outline-none text-right font-['Cairo'] font-medium text-[13px] leading-[1.2] text-[#111111] placeholder-[#989898]"
          />
        </label>
      </div>

      {/* Left (RTL): bell, chat, divider, the admin (Figma 2321:504) */}
      <div className="flex items-center gap-5.5 shrink-0">
        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#F8FAFC] transition-colors"
            aria-label="الاشعارات"
            title="الاشعارات"
          >
            <img
              src="/icons/topbar-bell.svg"
              alt=""
              width={16.6}
              height={17.4}
            />
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              aria-label="المحادثات"
              title="المحادثات"
            >
              <img
                src="/icons/topbar-chat.svg"
                alt=""
                width={21.3}
                height={22}
              />
            </button>
            <span className="w-px h-8 bg-[#ECECEC]" aria-hidden />
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex items-center gap-4 cursor-pointer hover:opacity-85 transition"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <span className="flex items-center gap-2">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  className="w-10 h-10 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="w-10 h-10 rounded-full bg-[#F1F5F9] shrink-0 flex items-center justify-center font-['Cairo'] font-bold text-[16px] text-primary">
                  {name.charAt(0)}
                </span>
              )}
              <span className="flex flex-col gap-0.5 text-right">
                <span className="font-['Cairo'] font-semibold text-[16px] text-[#111111] leading-[1.2] whitespace-nowrap">
                  {name}
                </span>
                <span className="font-['Cairo'] font-normal text-[13px] text-[#6B6A6A] leading-[1.2]">
                  مشرف عام
                </span>
              </span>
            </span>
            <img
              src="/icons/topbar-chevron.svg"
              alt=""
              width={24}
              height={24}
            />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div
                role="menu"
                className="absolute left-0 mt-2 w-48 bg-white border border-[#ECECEC] rounded-xl shadow-lg py-1 z-20 text-right"
              >
                <Link
                  role="menuitem"
                  href="/auth/two-step"
                  onClick={() => setMenuOpen(false)}
                  className="w-full px-4 py-2.5 text-sm text-[#111111] hover:bg-[#F8F9FA] flex items-center justify-end gap-2 font-['Cairo'] font-semibold transition"
                >
                  <span>التحقق بخطوتين</span>
                  <ShieldCheck className="w-4 h-4" />
                </Link>
                <button
                  role="menuitem"
                  onClick={onLogout}
                  className="w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center justify-end gap-2 font-['Cairo'] font-semibold transition"
                >
                  <span>تسجيل الخروج</span>
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
