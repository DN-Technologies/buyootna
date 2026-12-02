'use client'

/** «تحميل PDF»: the browser's print dialog, where it can be saved as a PDF. */
export default function PrintButton() {
  return (
    <button
      type="button"
      data-testid="invoice-print"
      onClick={() => window.print()}
      className="h-12 flex-1 rounded-full bg-brand px-6 text-sm font-bold text-white print:hidden"
    >
      تحميل / طباعة
    </button>
  )
}
