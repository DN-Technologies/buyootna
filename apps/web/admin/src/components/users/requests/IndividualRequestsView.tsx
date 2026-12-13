'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { RequestItem, RequestStatus } from './requests.types'
import { STATUS_LABELS, STATUS_STYLES } from './requests.types'
import RequestsEmptyState from './RequestsEmptyState'
import { formatRelativeArabicTime } from '@/lib/admin-dashboard'

export interface IndividualRequestsViewProps {
  requests: RequestItem[]
  onSelectRequest: (req: RequestItem) => void
}

const PAGE_SIZE = 8
const TYPE_LABEL = { private: 'خاص', public: 'عام' } as const

// Within a day «منذ ساعتين», else the date (Figma 5634:106784 / 106801)
function requestDate(req: RequestItem): string {
  if (req.createdAt) {
    const ms = Date.now() - new Date(req.createdAt).getTime()
    if (ms >= 0 && ms < 24 * 60 * 60 * 1000) {
      return formatRelativeArabicTime(req.createdAt)
    }
  }
  return req.date
}

function csvCell(value: string | number): string {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function exportCsv(rows: RequestItem[]) {
  const header = [
    'رقم الطلب',
    'العنوان',
    'النوع',
    'الحالة',
    'العروض',
    'تاريخ الطلب',
  ]
  const lines = rows.map((r) =>
    [
      r.code,
      r.title,
      TYPE_LABEL[r.type],
      STATUS_LABELS[r.status],
      r.type === 'private' ? '' : (r.offersCount ?? 0),
      r.date,
    ]
      .map(csvCell)
      .join(','),
  )
  const csv = [header.join(','), ...lines].join('\n')
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'requests.csv'
  link.click()
  URL.revokeObjectURL(url)
}

// Figma 5634:112528 / 112532 with the menus 5634:112536 / 112537
function FilterMenu<K extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: K
  options: { key: K; label: string }[]
  onChange: (key: K) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const active = value !== 'all'
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`h-8.5 flex items-center gap-2 px-2.5 rounded-md border bg-white cursor-pointer hover:bg-[#F8FAFC] ${
          active ? 'border-primary' : 'border-[#E2E8F0]'
        }`}
      >
        <span className="text-[14px] font-medium leading-none text-[#111111] whitespace-nowrap">
          {active ? options.find((o) => o.key === value)?.label : label}
        </span>
        <img
          src="/icons/filter-chevron.svg"
          width={12}
          height={12}
          alt=""
          className="mt-0.75 -rotate-90"
        />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full mt-1 w-36.75 bg-white rounded-md px-3 py-1.5 flex flex-col gap-0.5 shadow-[0_4px_6px_0_rgba(130,130,130,0.2),0_0_1px_0_rgba(130,130,130,0.32)] z-30"
        >
          {options.map((opt) => (
            <button
              key={opt.key}
              type="button"
              role="menuitemradio"
              aria-checked={value === opt.key}
              onClick={() => {
                onChange(opt.key)
                setOpen(false)
              }}
              className="h-8 flex items-center gap-1 w-full text-[14px] leading-none tracking-[-0.408px] text-[#111111] text-start cursor-pointer hover:text-primary"
            >
              {opt.label}
              {value === opt.key && (
                <img
                  src="/icons/menu-check.svg"
                  width={16}
                  height={16}
                  alt=""
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function IndividualRequestsView({
  requests,
  onSelectRequest,
}: IndividualRequestsViewProps) {
  // «فواتير الخدمات» is the next group (Requests-Invoices)
  const [indivTab, setIndivTab] = useState<'requests' | 'invoices'>('requests')
  const [typeFilter, setTypeFilter] = useState<'all' | 'private' | 'public'>(
    'all',
  )
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all')
  const [page, setPage] = useState(1)

  const filtered = useMemo(
    () =>
      requests.filter(
        (r) =>
          (typeFilter === 'all' || r.type === typeFilter) &&
          (statusFilter === 'all' || r.status === statusFilter),
      ),
    [requests, typeFilter, statusFilter],
  )
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  return (
    <div className="w-full font-['Cairo'] flex flex-col text-right" dir="rtl">
      {/* Figma 5634:106744 */}
      <div className="flex items-center gap-5 px-5 pt-4">
        <div
          role="tablist"
          className="flex-1 flex items-center gap-2.5 bg-white border border-[#ECECEC] rounded-lg"
        >
          {(
            [
              { key: 'requests', label: 'الطلبات' },
              { key: 'invoices', label: 'فواتير الخدمات' },
            ] as const
          ).map((tab, i) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={indivTab === tab.key}
              onClick={() => setIndivTab(tab.key)}
              className={`h-9 px-3 flex items-center text-[16px] leading-[1.2] tracking-[-0.408px] cursor-pointer ${
                indivTab === tab.key
                  ? `bg-primary text-white font-bold ${i === 0 ? 'rounded-r-lg' : 'rounded-lg'}`
                  : 'text-[#6B6A6A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <FilterMenu
            label="النوع"
            value={typeFilter}
            options={[
              { key: 'all', label: 'الكل' },
              { key: 'private', label: 'خاص' },
              { key: 'public', label: 'عام' },
            ]}
            onChange={(k) => {
              setTypeFilter(k)
              setPage(1)
            }}
          />
          <FilterMenu
            label="الحالة"
            value={statusFilter}
            options={[
              { key: 'all', label: 'الكل' },
              { key: 'pending', label: STATUS_LABELS.pending },
              { key: 'responded', label: STATUS_LABELS.responded },
              { key: 'accepted', label: STATUS_LABELS.accepted },
              { key: 'rejected', label: STATUS_LABELS.rejected },
            ]}
            onChange={(k) => {
              setStatusFilter(k)
              setPage(1)
            }}
          />
          <button
            type="button"
            onClick={() => exportCsv(filtered)}
            disabled={filtered.length === 0}
            className="h-8.5 flex items-center gap-2 px-3 rounded-md border border-[#E2E8F0] bg-white cursor-pointer hover:bg-[#F8FAFC] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <img
              src="/icons/export-download.svg"
              width={16}
              height={16}
              alt=""
            />
            <span className="h-2.5 flex items-center text-[14px] font-bold leading-none tracking-[-0.408px] text-[#111111]">
              تصدير
            </span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="pt-4">
          <RequestsEmptyState typeFilter={typeFilter} />
        </div>
      ) : (
        <>
          {/* Figma 5634:106764: full width, the tab's own border around it */}
          <div className="mt-3.5 pb-4">
            <table className="w-full text-right">
              <thead>
                <tr className="bg-[#F7FAF9] border-y border-[#ECECEC] h-11">
                  {[
                    'رقم الطلب',
                    'النوع',
                    'الحالة',
                    'العروض',
                    'تاريخ الطلب',
                    'الاجراءات',
                  ].map((h, i) => (
                    <th
                      key={h}
                      scope="col"
                      className={`pt-3 pb-4 text-[12px] font-semibold leading-[16.5px] text-[#6B6A6A] align-top ${
                        i === 0 ? 'pr-6' : i === 5 ? 'pl-5 w-22.5' : ''
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((req) => (
                  <tr
                    key={req.id}
                    className="h-12 border-b-[0.5px] border-[#ECECEC]"
                  >
                    <td className="pr-6 w-50.5">
                      <div className="flex flex-col gap-1.5 w-44.5">
                        <span className="text-[13px] font-medium leading-none text-[#111111] truncate">
                          {req.title}
                        </span>
                        <span className="text-[12px] font-semibold leading-none text-[#6B6A6A]">
                          {req.code}
                        </span>
                      </div>
                    </td>
                    <td className="text-[12px] leading-[19.5px] text-[#6B6A6A]">
                      {TYPE_LABEL[req.type]}
                    </td>
                    <td>
                      <span
                        className={`inline-flex items-center h-5 px-1.5 rounded-full text-[12px] font-medium leading-[1.2] tracking-[-0.408px] whitespace-nowrap ${STATUS_STYLES[req.status]}`}
                      >
                        {STATUS_LABELS[req.status]}
                      </span>
                    </td>
                    <td className="text-[12px] leading-[19.5px] text-[#6B6A6A]">
                      {/* A private request goes to one company: no offers */}
                      {req.type === 'private'
                        ? 'ـــــــ'
                        : (req.offersCount ?? 0)}
                    </td>
                    <td className="text-[12px] leading-[19.5px] text-[#6B6A6A] whitespace-nowrap">
                      {requestDate(req)}
                    </td>
                    <td className="pl-5">
                      <button
                        type="button"
                        onClick={() => onSelectRequest(req)}
                        className="text-[13px] font-bold leading-[19.5px] text-primary cursor-pointer hover:underline"
                      >
                        عرض
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Figma 5634:106913 */}
          <div className="flex items-center justify-between px-4 py-3 h-14 border-t border-[#ECECEC]">
            <p className="text-[12px] leading-4.5 text-[#A0A0A0]">
              {shown.length} من {filtered.length} طلبات
            </p>
            <nav aria-label="الصفحات" className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setPage(current - 1)}
                disabled={current === 1}
                className="flex items-center gap-1 text-[14px] leading-5 text-[#111111] disabled:text-[#A0A0A0] cursor-pointer disabled:cursor-default"
              >
                <img
                  src={
                    current === 1
                      ? '/icons/page-prev.svg'
                      : '/icons/page-next.svg'
                  }
                  width={16}
                  height={16}
                  alt=""
                  className={current === 1 ? '-scale-x-100' : ''}
                />
                السابق
              </button>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-current={n === current ? 'page' : undefined}
                    onClick={() => setPage(n)}
                    className={`size-6 flex items-center justify-center rounded-lg text-[14px] font-medium leading-5 cursor-pointer ${
                      n === current
                        ? 'bg-primary text-white'
                        : 'text-[#111111] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPage(current + 1)}
                disabled={current === pages}
                className="flex items-center gap-1 text-[14px] leading-5 text-[#111111] disabled:text-[#A0A0A0] cursor-pointer disabled:cursor-default"
              >
                التالي
                <img
                  src={
                    current === pages
                      ? '/icons/page-prev.svg'
                      : '/icons/page-next.svg'
                  }
                  width={16}
                  height={16}
                  alt=""
                  className={current === pages ? '' : '-scale-x-100'}
                />
              </button>
            </nav>
          </div>
        </>
      )}
    </div>
  )
}
