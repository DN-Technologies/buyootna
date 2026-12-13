'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */

// Figma 5634:106913: «N من M <noun>», السابق, the pages, التالي
export default function TabPager({
  page,
  pages,
  shown,
  total,
  noun,
  onPage,
  divided = true,
}: {
  page: number
  pages: number
  shown: number
  total: number
  noun: string
  onPage: (page: number) => void
  // The line above it: inside a card yes, under a card (السجل) no
  divided?: boolean
}) {
  return (
    <div className={`flex items-center justify-between px-4 py-3 h-14 ${divided ? 'border-t border-[#ECECEC]' : ''}`}>
      <p className="text-[12px] leading-[18px] text-[#A0A0A0]">
        {shown} من {total} {noun}
      </p>
      <nav aria-label="الصفحات" className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => onPage(page - 1)}
          disabled={page === 1}
          className="flex items-center gap-1 text-[14px] leading-5 text-[#111111] disabled:text-[#A0A0A0] cursor-pointer disabled:cursor-default"
        >
          <img
            src={page === 1 ? '/icons/page-prev.svg' : '/icons/page-next.svg'}
            width={16}
            height={16}
            alt=""
            className={page === 1 ? '-scale-x-100' : ''}
          />
          السابق
        </button>
        <div className="flex items-center gap-1.5">
          {/* Up to five numbers around the current page */}
          {Array.from({ length: Math.min(pages, 5) }, (_, i) =>
            Math.min(Math.max(1, page - 2), Math.max(1, pages - 4)) + i,
          ).map((n) => (
            <button
              key={n}
              type="button"
              aria-current={n === page ? 'page' : undefined}
              onClick={() => onPage(n)}
              className={`size-6 flex items-center justify-center rounded-lg text-[14px] font-medium leading-5 cursor-pointer ${
                n === page ? 'bg-primary text-white' : 'text-[#111111] hover:bg-[#F1F5F9]'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onPage(page + 1)}
          disabled={page === pages}
          className="flex items-center gap-1 text-[14px] leading-5 text-[#111111] disabled:text-[#A0A0A0] cursor-pointer disabled:cursor-default"
        >
          التالي
          <img
            src={page === pages ? '/icons/page-prev.svg' : '/icons/page-next.svg'}
            width={16}
            height={16}
            alt=""
            className={page === pages ? '' : '-scale-x-100'}
          />
        </button>
      </nav>
    </div>
  )
}
