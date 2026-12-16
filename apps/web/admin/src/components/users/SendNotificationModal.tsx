'use client'

import React, { useState } from 'react'
import { X, Send, Bell } from 'lucide-react'
import { UserRow } from './UserTable'
import { notifyUsers } from '@/lib/admin-verifications'

interface SendNotificationModalProps {
  user: UserRow | null
  // «ارسال اشعار جماعي»: every selected user (else just `user`)
  users?: UserRow[] | null
  isOpen: boolean
  onClose: () => void
  // How many got it, and the title (for the toast)
  onSuccess: (notifiedCount: number, title: string) => void
}

/**
 * «إرسال إشعار للمستخدم»: POST /admin/users/notify puts the message in each
 * user's notifications in the app, pushes it to their phones and emails it.
 * It used to only wait and close, so nothing was ever sent.
 */
export default function SendNotificationModal({
  user,
  users,
  isOpen,
  onClose,
  onSuccess,
}: SendNotificationModalProps) {
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const recipients = users && users.length > 0 ? users : user ? [user] : []
  if (!isOpen || recipients.length === 0) return null

  const close = () => {
    setError(null)
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !message.trim() || loading) return

    setLoading(true)
    setError(null)
    try {
      const res = await notifyUsers({
        userIds: recipients.map((r) => r.id),
        title: title.trim(),
        message: message.trim(),
      })
      if (res.notifiedCount === 0) {
        setError('لم يتم إرسال الإشعار. حاول مرة أخرى.')
        return
      }
      onSuccess(res.notifiedCount, title.trim())
      setTitle('')
      setMessage('')
      close()
    } catch (err: unknown) {
      const apiMessage = (err as { response?: { data?: { message?: unknown } } })
        ?.response?.data?.message
      setError(
        typeof apiMessage === 'string'
          ? apiMessage
          : 'تعذر إرسال الإشعار. حاول مرة أخرى.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" dir="rtl">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-[#ECECEC] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECECEC]">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            <h3 className="font-['Cairo'] font-bold text-[18px] text-[#111111]">
              إرسال إشعار للمستخدم
            </h3>
          </div>
          <button
            type="button"
            onClick={close}
            className="p-1 rounded-lg text-[#6B6A6A] hover:bg-[#F8FAFC] hover:text-[#111111] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 font-['Cairo']">
          {/* User Info Snippet */}
          <div className="bg-[#F8FAFC] rounded-xl p-3 border border-[#ECECEC] text-right">
            {recipients.length === 1 ? (
              <>
                <p className="font-semibold text-[14px] text-[#111111]">
                  إلى: {recipients[0].name}
                </p>
                <p className="text-[12px] text-[#6B6A6A] mt-0.5">{recipients[0].email}</p>
              </>
            ) : (
              <p className="font-semibold text-[14px] text-[#111111]">
                إلى: {recipients.length} مستخدمين
              </p>
            )}
          </div>

          {/* Title input */}
          <div className="space-y-1 text-right">
            <label className="block text-[13px] font-semibold text-[#111111]">
              عنوان الإشعار
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: تنبيه بخصوص تجديد باقة الاشتراك"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] text-[14px] outline-none focus:border-primary transition-colors text-right"
            />
          </div>

          {/* Body textarea */}
          <div className="space-y-1 text-right">
            <label className="block text-[13px] font-semibold text-[#111111]">
              نص الإشعار
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب تفاصيل الإشعار هنا..."
              className="w-full p-3 rounded-xl border border-[#E2E8F0] text-[14px] outline-none focus:border-primary transition-colors text-right resize-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-[13px] text-[#E01E1E] text-right">
              {error}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-4 border-t border-[#ECECEC]">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-primary disabled:opacity-60 hover:bg-[#10243B] text-white py-2.5 rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{loading ? 'جاري الإرسال...' : 'إرسال الإشعار'}</span>
            </button>
            <button
              type="button"
              onClick={close}
              className="px-5 py-2.5 rounded-xl border border-[#E2E8F0] text-[#111111] font-medium text-[14px] hover:bg-[#F8FAFC] cursor-pointer transition-colors"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
