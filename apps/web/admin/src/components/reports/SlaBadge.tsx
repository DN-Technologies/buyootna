'use client'

import type { ReportSla } from '@/lib/admin-reports'

const STYLE: Record<ReportSla['state'], { label: (h: number) => string; cls: string }> = {
  ok: { label: (h) => `باقٍ ${Math.max(0, Math.floor(24 - h))} س`, cls: 'bg-[#E7F8F1] text-[#0E9F6E]' },
  warning: { label: (h) => `باقٍ ${Math.max(0, Math.floor(24 - h))} س`, cls: 'bg-[rgba(245,184,70,0.15)] text-[#8A5A00]' },
  late: { label: (h) => `باقٍ ${Math.max(0, Math.floor(24 - h))} س`, cls: 'bg-[#FDECEC] text-[#E5484D]' },
  overdue: { label: (h) => `متأخر ${Math.floor(h - 24)} س`, cls: 'bg-[#E5484D] text-white' },
  met: { label: (h) => `خلال ${Math.round(h)} س`, cls: 'bg-[#F1F1F1] text-[#6B6A6A]' },
  missed: { label: (h) => `بعد ${Math.round(h)} س`, cls: 'bg-[#FDECEC] text-[#E5484D]' },
}

const TITLE: Record<ReportSla['state'], string> = {
  ok: 'مفتوح، أقل من 12 ساعة',
  warning: 'مفتوح منذ 12 ساعة أو أكثر',
  late: 'مفتوح منذ 20 ساعة أو أكثر: أُبلغ المالك',
  overdue: 'تجاوز 24 ساعة',
  met: 'أُغلق خلال 24 ساعة',
  missed: 'أُغلق بعد 24 ساعة',
}

/** Where a report stands against the 24 hours (admin-v2-trust). */
export function SlaBadge({ sla }: { sla: ReportSla }) {
  const s = STYLE[sla.state]
  return (
    <span
      title={TITLE[sla.state]}
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${s.cls}`}
    >
      {s.label(sla.hours)}
    </span>
  )
}
