'use client'

/* eslint-disable @next/next/no-img-element -- the request's own photo, a remote URL */
import { useEffect } from 'react'

/**
 * «Opened pic» (Figma 5634:110840): the photo in a 798×615 box centred on
 * the screen, over the sheet. A click outside it or Escape closes only the
 * viewer (the sheet stays open).
 */
export default function PhotoViewer({
  src,
  onClose,
}: {
  src: string
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // Before the sheet's own Escape (which would close the sheet)
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="عرض الصورة"
      onClick={onClose}
    >
      <div
        className="w-[798px] h-[615px] max-w-full max-h-full bg-[#2E2C36] flex items-center justify-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <img src={src} alt="" className="w-full h-full object-contain" />
      </div>
    </div>
  )
}
