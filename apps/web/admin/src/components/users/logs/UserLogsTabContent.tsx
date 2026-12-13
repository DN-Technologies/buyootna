'use client'

import { useCallback, useEffect, useState } from 'react'
import TabPager from '@/components/users/requests/TabPager'
import LogDetailDrawer from './LogDetailDrawer'
import { AdminLogRow, fetchUserLogs } from '@/lib/admin-logs'
import { LOG_ACTION_LABEL } from '@/lib/log-labels'

const PAGE_SIZE = 10

const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
]

// «8 يوليو 2026 - 10:30 ص» as the frame
export function logTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const h = d.getHours()
  const hh = String(h % 12 === 0 ? 12 : h % 12).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} - ${hh}:${mm} ${h < 12 ? 'ص' : 'م'}`
}

// «LOG-3F2A9C»: a short, stable reference (entries have no running number)
export function logReference(id: string): string {
  return `LOG-${id.replace(/-/g, '').slice(0, 6).toUpperCase()}`
}

export default function UserLogsTabContent({ userId }: { userId: string }) {
  const [logs, setLogs] = useState<AdminLogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [selectedLog, setSelectedLog] = useState<AdminLogRow | null>(null)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetchUserLogs(userId, currentPage, PAGE_SIZE)
      setLogs(res.data)
      setTotalPages(res.meta.totalPages || 1)
      setTotal(res.meta.total)
    } catch (err) {
      console.error('Failed to load user logs:', err)
    } finally {
      setLoading(false)
    }
  }, [userId, currentPage])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="w-full py-16 text-center text-[#6B6A6A] font-['Cairo']">
        جاري التحميل...
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 w-full font-['Cairo']" dir="rtl">
      {/* Figma 5634:107888 */}
      <div className="bg-white border border-[#ECECEC] rounded-lg overflow-hidden w-full">
        {logs.length === 0 ? (
          <p className="text-[13px] text-[#6B6A6A] text-center py-8">لا يوجد سجل عمليات لهذا المستخدم.</p>
        ) : (
          <table className="w-full text-right">
            <thead>
              <tr className="bg-[#F7FAF9] border-b border-[#ECECEC] h-11">
                {['رقم العملية', 'الاجراء', 'المسؤل', 'تاريخ التسجيل', 'الاجراءات'].map((h, i) => (
                  <th
                    key={h}
                    scope="col"
                    className={`text-[12px] font-semibold leading-[16.5px] text-[#6B6A6A] ${
                      i === 0 ? 'pr-6 w-[230px]' : i === 4 ? 'pl-5 w-[100px]' : ''
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const system = log.actorType === 'SYSTEM'
                const actor = system ? 'النظام' : log.actorAdmin?.name || 'مشرف'
                return (
                  <tr key={log.id} className="h-12.5 border-b-[0.5px] border-[#ECECEC] last:border-b-0">
                    <td className="pr-6 text-[13px] leading-[1.5] text-[#111111]" dir="ltr" style={{ textAlign: 'right' }}>
                      {logReference(log.id)}
                    </td>
                    <td>
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[13px] font-medium leading-none text-[#111111]">
                          {LOG_ACTION_LABEL[log.action] || log.action}
                        </span>
                        {log.targetLabel && (
                          <span className="text-[12px] leading-none text-[#6B6A6A]">{log.targetLabel}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="size-8 rounded-full bg-[#BEEFB9] text-[#0F1828] text-[11.6px] font-medium flex items-center justify-center shrink-0">
                          {system ? 'ن' : actor.charAt(0)}
                        </span>
                        <span className="text-[13px] leading-none text-[#111111]">
                          <bdi>{actor}</bdi>
                          {!system && <span className="text-[#6B6A6A]"> (مشرف)</span>}
                        </span>
                      </div>
                    </td>
                    <td className="text-[12px] leading-[19.5px] text-[#6B6A6A] whitespace-nowrap">
                      {logTime(log.createdAt)}
                    </td>
                    <td className="pl-5">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="text-[13px] font-bold leading-[19.5px] text-primary cursor-pointer hover:underline"
                      >
                        عرض
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {total > 0 && (
        <TabPager
          page={currentPage}
          pages={totalPages}
          shown={logs.length}
          total={total}
          noun="عمليات"
          onPage={setCurrentPage}
          divided={false}
        />
      )}

      {/* Log Detail Slide-Over Drawer */}
      <LogDetailDrawer
        open={!!selectedLog}
        log={selectedLog}
        onClose={() => setSelectedLog(null)}
      />
    </div>
  )
}
