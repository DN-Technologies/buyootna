'use client'

import { CohortCell, CohortRow } from '@/lib/admin-growth'
import InfoTip from '@/components/activity/InfoTip'

interface RetentionHeatmapProps {
  cohorts: CohortRow[]
  average: (number | null)[]
  // Set when the admin may open the accounts behind a cell (users.view)
  onOpenCell?: (cohort: CohortRow, cell: CohortCell) => void
}

const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`)

// Darker = more of the cohort still around; same navy as the portal
function cellColor(share: number | null): { bg: string; fg: string } {
  if (share === null) return { bg: '#F8FAFC', fg: '#A0A0A0' }
  const alpha = 0.08 + share * 0.82
  return { bg: `rgba(21, 48, 77, ${alpha.toFixed(2)})`, fg: share > 0.45 ? '#FFFFFF' : '#111111' }
}

const STATE_NOTE: Record<CohortCell['state'], string> = {
  final: '',
  open: 'هذا الأسبوع لم ينتهِ: الرقم قد يزيد',
  incomplete: 'الأسبوع يبدأ قبل بدء السجل: الرقم حدّ أدنى',
  future: 'لم يحن بعد',
}

/** Weekly retention heat map: rows = signup week, columns W0…W8. */
export default function RetentionHeatmap({ cohorts, average, onOpenCell }: RetentionHeatmapProps) {
  const columns = average.length
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#ECECEC] bg-white">
      <table className="w-full min-w-200 border-separate border-spacing-1 p-2 text-[13px]">
        <thead>
          <tr className="text-[#6B6A6A]">
            <th className="px-3 py-2 text-right font-bold whitespace-nowrap">أسبوع التسجيل</th>
            <th className="px-3 py-2 text-right font-bold whitespace-nowrap">الحسابات</th>
            {Array.from({ length: columns }, (_, n) => (
              <th key={n} className="px-2 py-2 text-center font-bold whitespace-nowrap" dir="ltr">
                W{n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cohorts.map((cohort) => (
            <tr key={cohort.weekStart}>
              <td className="px-3 py-2 whitespace-nowrap text-[#111111]" dir="ltr">
                {cohort.weekStart}
              </td>
              <td className="px-3 py-2 font-bold text-[#111111]">{cohort.size.toLocaleString('en-US')}</td>
              {cohort.cells.map((cell) => {
                const { bg, fg } = cellColor(cell.state === 'future' ? null : cell.share)
                const clickable = !!onOpenCell && cell.state !== 'future' && cohort.size > 0
                const title = [
                  cell.active === null ? null : `${cell.active} من ${cohort.size}`,
                  STATE_NOTE[cell.state] || null,
                ]
                  .filter(Boolean)
                  .join(' · ')
                const content = cell.state === 'future' ? '' : pct(cell.share)
                return (
                  <td key={cell.n} className="p-0">
                    <button
                      type="button"
                      disabled={!clickable}
                      onClick={() => clickable && onOpenCell?.(cohort, cell)}
                      title={title}
                      style={{ background: bg, color: fg }}
                      className={`h-9 w-full min-w-14 rounded-md text-center font-bold ${
                        cell.state === 'incomplete' || cell.state === 'open' ? 'outline outline-1 outline-dashed outline-[#A0A0A0]' : ''
                      } ${clickable ? 'cursor-pointer hover:ring-2 hover:ring-[#F5B846]' : 'cursor-default'}`}
                    >
                      <span dir="ltr">
                        {cell.state === 'incomplete' && content ? '≥' : ''}
                        {content}
                      </span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
          <tr className="text-[#6B6A6A]">
            <td className="px-3 py-2 font-bold whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5">
                المتوسط
                <InfoTip text="متوسط كل عمود موزوناً بحجم المجموعة، من الخانات المكتملة فقط (أسابيع انتهت وبعد بدء السجل)." />
              </span>
            </td>
            <td />
            {average.map((v, n) => (
              <td key={n} className="px-2 py-2 text-center font-bold">
                {pct(v)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )
}
