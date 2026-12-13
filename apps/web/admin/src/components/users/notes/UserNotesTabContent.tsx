'use client'

import { useCallback, useEffect, useState } from 'react'
/* eslint-disable @next/next/no-img-element -- local SVG icons from Figma */
import DeleteNoteDialog from './DeleteNoteDialog'
import {
  AdminNoteRow,
  createNote,
  deleteNote,
  fetchUserNotes,
  updateNote,
} from '@/lib/admin-notes'
import { formatRelativeArabicTime } from '@/lib/admin-dashboard'
import { getStoredUser } from '@/lib/auth'

function errorText(err: unknown, fallback: string): string {
  const msg = (err as { response?: { data?: { message?: unknown } } })?.response?.data?.message
  if (Array.isArray(msg)) return msg.join('، ')
  if (typeof msg === 'string' && msg) return msg
  return fallback
}

export default function UserNotesTabContent({ userId }: { userId: string }) {
  const [notes, setNotes] = useState<AdminNoteRow[]>([])
  const [loading, setLoading] = useState(true)
  const [newNoteText, setNewNoteText] = useState('')
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // The signed-in admin, to offer «تعديل» on their own notes only
  const [me, setMe] = useState<string | null>(null)
  useEffect(() => setMe(getStoredUser()?.id ?? null), [])

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const rows = await fetchUserNotes(userId)
      setNotes(rows)
    } catch (err) {
      console.error('Failed to load notes:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  async function handleAddOrUpdateNote() {
    if (!newNoteText.trim() || submitting) return
    setSubmitting(true)
    setError(null)
    try {
      if (editingNoteId) {
        await updateNote(editingNoteId, newNoteText.trim())
        setEditingNoteId(null)
      } else {
        await createNote(userId, { content: newNoteText.trim() })
      }
      setNewNoteText('')
      await load()
    } catch (err) {
      console.error('Failed to save note:', err)
      setError(errorText(err, 'تعذر حفظ الملاحظة، حاول مرة أخرى.'))
    } finally {
      setSubmitting(false)
    }
  }

  function handleStartEdit(note: AdminNoteRow) {
    setEditingNoteId(note.id)
    setNewNoteText(note.content)
  }

  function handleCancel() {
    setNewNoteText('')
    setEditingNoteId(null)
    setError(null)
  }

  async function handleDeleteConfirm() {
    if (!deleteTargetId) return
    try {
      await deleteNote(deleteTargetId)
      if (editingNoteId === deleteTargetId) {
        handleCancel()
      }
      setDeleteTargetId(null)
      await load()
    } catch (err) {
      console.error('Failed to delete note:', err)
    }
  }

  if (loading) {
    return (
      <div className="w-full py-16 text-center text-[#6B6A6A] font-['Cairo']">
        جاري التحميل...
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 w-full font-['Cairo']" dir="rtl">
      {/* Top Section: Notes List or Empty State */}
      {notes.length === 0 ? (
        // Figma 5634:109424
        <div className="flex flex-col items-center gap-3 w-full text-center">
          <div className="flex flex-col items-center gap-2 px-6">
            <div className="size-16 flex items-center justify-center">
              <img src="/icons/empty-notes.svg" width={51.3333} height={51.3333} alt="" />
            </div>
            <img src="/icons/empty-notes-shadow.svg" width={64} height={5} alt="" />
          </div>
          <div className="flex flex-col items-center gap-2">
            <h3 className="text-[16px] font-bold leading-normal text-[#111111]">لا توجد أي ملاحظات حاليا</h3>
            <p className="w-82.5 text-[14px] font-semibold leading-[1.5] tracking-[0.28px] text-[#6B6A6A] [text-box:trim-both_cap_alphabetic]">
              ستظهر الملاحظات هنا فور اضافتها من المشرفين.
            </p>
          </div>
        </div>
      ) : (
        // Figma 5634:109222: one card per note, newest first
        <div className="flex flex-col gap-4 w-full max-h-[300px] overflow-y-auto">
          {notes.map((note) => {
            const mine = !!me && note.authorAdminId === me
            const author = note.authorAdmin?.name || note.authorAdmin?.email || 'مشرف'
            return (
              <article key={note.id} className="bg-white border border-[#ECECEC] rounded-md p-3 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 flex flex-col gap-2.5 min-w-0 text-right">
                    <h4 className="text-[16px] font-medium leading-[1.3] text-black">{note.title}</h4>
                    <p className="text-[14px] leading-[1.5] tracking-[-0.408px] text-[#6B6A6A] whitespace-pre-line [text-box:trim-both_cap_alphabetic]">
                      {note.content}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {/* Only its author edits a note (the API agrees) */}
                    {mine && (
                      <button
                        type="button"
                        onClick={() => handleStartEdit(note)}
                        aria-label="تعديل الملاحظة"
                        className="size-10 flex items-center justify-center rounded cursor-pointer hover:bg-[#F1F5F9]"
                      >
                        <img src="/icons/note-edit.svg" width={20} height={20} alt="" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(note.id)}
                      aria-label="حذف الملاحظة"
                      className="size-10 flex items-center justify-center rounded cursor-pointer hover:bg-[#FEF3F2]"
                    >
                      <img src="/icons/note-delete.svg" width={16} height={16} alt="" />
                    </button>
                  </div>
                </div>
                <p className="h-2.5 flex items-center text-[13px] leading-none text-[#6B6A6A]">
                  <bdi>{author}</bdi>&nbsp;· {formatRelativeArabicTime(note.createdAt)}
                </p>
              </article>
            )
          })}
        </div>
      )}

      {/* Figma 5634:109222: the composer */}
      <div className="flex flex-col gap-3 w-full">
        <textarea
          value={newNoteText}
          onChange={(e) => setNewNoteText(e.target.value)}
          placeholder="اكتب ملاحظة داخلية...."
          aria-label={editingNoteId ? 'تعديل الملاحظة' : 'ملاحظة داخلية جديدة'}
          className="h-33.5 w-full bg-[#FEFEFE] border border-[#ECECEC] rounded px-4 py-2.5 text-[14px] leading-[1.5] tracking-[-0.408px] text-[#111111] text-right placeholder:text-[#979797] resize-none focus:outline-none focus:border-primary"
        />
        {error && (
          <p role="alert" className="text-[13px] font-medium text-[#9C1E28] text-right">{error}</p>
        )}
        <div className="flex items-center gap-1.5 justify-end">
          <button
            type="button"
            onClick={handleAddOrUpdateNote}
            disabled={!newNoteText.trim() || submitting}
            className="h-10 px-4 rounded-2xl bg-primary text-white text-[14px] font-bold leading-none cursor-pointer hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {editingNoteId ? 'تحديث الملاحظة' : 'اضف الملاحظة'}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="h-10 px-4 rounded-2xl border border-[#E2E8F0] bg-white text-[#111111] text-[14px] font-bold leading-none cursor-pointer hover:bg-[#F8FAFC]"
          >
            إلغاء
          </button>
        </div>
      </div>

      <DeleteNoteDialog
        open={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  )
}
