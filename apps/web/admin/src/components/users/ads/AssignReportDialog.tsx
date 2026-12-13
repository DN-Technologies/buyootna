'use client'

/* eslint-disable @next/next/no-img-element -- local SVG icon from Figma */
import { useEffect, useMemo, useState } from 'react'
import { AdminModerator, fetchAssignableAdmins } from '@/lib/admin-reports'

// Figma 5634:112746 (dialog) and 5634:112832 (list). Under each name the
// list shows the admin's email: admins have no job title yet (D31, phase 2).
export default function AssignReportDialog({
  onClose,
  onConfirm,
}: {
  onClose: () => void
  onConfirm: (admin: AdminModerator) => void
}) {
  const [admins, setAdmins] = useState<AdminModerator[]>([])
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<AdminModerator | null>(null)

  useEffect(() => {
    fetchAssignableAdmins()
      .then(setAdmins)
      .catch((err) => console.error('Failed to load admins:', err))
  }, [])

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return admins
    return admins.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.email ?? '').toLowerCase().includes(q),
    )
  }, [admins, query])

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-report-title"
        className="bg-white rounded-xl p-6 flex flex-col gap-8 items-center w-full max-w-125 relative font-['Cairo']"
        dir="rtl"
      >
        <div className="flex flex-col gap-6 w-full">
          <div className="flex flex-col gap-2 items-center text-center w-full">
            <p
              id="assign-report-title"
              className="text-[18px] font-bold leading-normal text-[#111111]"
            >
              اسناد البلاغ
            </p>
            <p className="h-2.5 flex items-center text-[14px] leading-none tracking-[-0.408px] text-[#6B6A6A]">
              قم باختيار احد المشرفين ليقوم متابعة وحل هذا البلاغ
            </p>
          </div>

          <div className="flex flex-col gap-3 w-full relative">
            <label
              htmlFor="assign-report-admin"
              className="h-2.5 flex items-center text-[14px] font-medium leading-none tracking-[-0.408px] text-[#111111]"
            >
              اختر المشرف
            </label>
            <div className="bg-white border border-[#ECECEC] rounded-lg h-11.5 w-full flex items-center gap-2 px-3 focus-within:border-primary">
              <input
                id="assign-report-admin"
                role="combobox"
                aria-expanded={open}
                aria-controls="assign-report-admins"
                autoComplete="off"
                value={selected && !open ? selected.name : query}
                onFocus={() => setOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSelected(null)
                  setOpen(true)
                }}
                placeholder="اختر أو اكتب اسم او بريد المشرف"
                className="flex-1 min-w-0 bg-transparent outline-none text-[14px] leading-[1.5] tracking-[-0.408px] text-[#111111] text-right placeholder:text-[#979797]"
              />
              <button
                type="button"
                aria-label="عرض المشرفين"
                onClick={() => setOpen((v) => !v)}
                className="shrink-0 cursor-pointer"
              >
                <img src="/icons/select-chevron-18.svg" width={18} height={18} alt="" />
              </button>
            </div>

            {open && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setOpen(false)}
                />
                <div
                  id="assign-report-admins"
                  role="listbox"
                  className="absolute top-full mt-1.5 w-full max-h-60 overflow-y-auto bg-white border border-[#ECECEC] rounded-lg px-4 py-3 flex flex-col gap-2 shadow-[0_2px_1px_rgba(33,37,41,0.06),0_0_0.5px_rgba(33,37,41,0.08)] z-20"
                >
                  {matches.length === 0 ? (
                    <p className="text-[13px] text-[#6B6A6A] text-center py-2">
                      {admins.length === 0
                        ? 'لا يوجد مشرفون متاحون'
                        : 'لا يوجد مشرف بهذا الاسم أو البريد'}
                    </p>
                  ) : (
                    matches.map((admin) => (
                      <button
                        key={admin.id}
                        type="button"
                        role="option"
                        aria-selected={selected?.id === admin.id}
                        onClick={() => {
                          setSelected(admin)
                          setQuery('')
                          setOpen(false)
                        }}
                        className="flex items-center gap-2 w-full cursor-pointer hover:opacity-80"
                      >
                        <div className="size-8 rounded-full bg-[#BEEFB9] flex items-center justify-center text-[#0F1828] text-[11.6px] font-medium shrink-0">
                          {admin.name.charAt(0)}
                        </div>
                        <div className="flex flex-col text-right min-w-0">
                          <p className="text-[13px] font-semibold leading-[19.5px] text-[#111111] truncate">
                            {admin.name}
                          </p>
                          {admin.email && admin.email !== admin.name && (
                            <p className="text-[12px] leading-[16.5px] text-[#6B6A6A] truncate">
                              {admin.email}
                            </p>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 w-full">
          <button
            type="button"
            disabled={!selected}
            onClick={() => selected && onConfirm(selected)}
            className="flex-1 h-11.5 flex items-center justify-center rounded-3xl bg-primary text-white text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed"
          >
            اسناد الاعلان
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11.5 flex items-center justify-center rounded-3xl border border-[#E2E8F0] bg-white text-[#111111] text-[14px] font-semibold tracking-[0.28px] cursor-pointer hover:bg-[#F8FAFC]"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  )
}
