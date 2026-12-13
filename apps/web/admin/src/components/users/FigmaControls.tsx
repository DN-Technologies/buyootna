'use client'

// The design's own 16px radio and checkbox (Figma "Icons / Funcational /
// Common"), used by the users drawers and dialogs.

export function Radio({ checked }: { checked: boolean }) {
  return (
    <img
      src={checked ? '/icons/radio-on.svg' : '/icons/radio-off.svg'}
      width={16}
      height={16}
      alt=""
      className="shrink-0"
    />
  )
}

export function Checkbox({ checked }: { checked: boolean }) {
  return (
    <img
      src={checked ? '/icons/checkbox-sm-on.svg' : '/icons/checkbox-sm-off.svg'}
      width={16}
      height={16}
      alt=""
      className="shrink-0"
    />
  )
}
