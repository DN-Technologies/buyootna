'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2, ShieldCheck, UsersRound, X } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { useAdminAccess } from '@/components/access/AdminAccessContext'
import {
  AdminPermission,
  AdminRolesResponse,
  AdminTeamMember,
  fetchAdminRoles,
  fetchAdminTeam,
  setAdminRoles,
} from '@/lib/admin-access'
import { errorMessage, resetAdminTwoStep } from '@/lib/admin-two-step'

const AREA_LABEL: Record<string, string> = {
  dashboard: 'لوحة التحكم',
  analytics: 'النمو والنشاط',
  users: 'الحسابات',
  verifications: 'التوثيق',
  reports: 'البلاغات والمحتوى',
  billing: 'المالية',
  platform: 'المنصة',
  team: 'الفريق',
}

function formatDateTime(iso: string | null) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('ar', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    calendar: 'gregory',
    numberingSystem: 'latn',
    timeZone: 'Asia/Kuwait',
  }).format(new Date(iso))
}

function errorText(err: unknown): string {
  const msg = (err as { response?: { data?: { message?: unknown } } })?.response
    ?.data?.message
  if (Array.isArray(msg)) return msg.join('، ')
  if (typeof msg === 'string' && msg) return msg
  return 'تعذر حفظ الأدوار، حاول مرة أخرى.'
}

/**
 * «فريق الإدارة والأدوار» (Super Admin plan F7): every admin with their
 * roles, and the roles with what they allow. Only an Owner changes roles;
 * the server checks that, audits it, and never lets the last Owner go.
 */
export default function TeamPage() {
  const { me } = useAdminAccess()
  const [team, setTeam] = useState<AdminTeamMember[] | null>(null)
  const [roles, setRoles] = useState<AdminRolesResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<AdminTeamMember | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const load = useCallback(() => {
    setError(null)
    Promise.all([fetchAdminTeam(), fetchAdminRoles()])
      .then(([t, r]) => {
        setTeam(t)
        setRoles(r)
      })
      .catch(() => setError('تعذر تحميل فريق الإدارة.'))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const canManage = me?.isOwner === true

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'فريق الإدارة والأدوار']}
        title="فريق الإدارة والأدوار"
        subtitle="من يدخل لوحة التحكم، وما يستطيع كل دور فعله. إسناد الأدوار للمالك فقط، وكل تغيير يُسجَّل في سجل العمليات."
        showExport={false}
      />

      {toast && (
        <div className="bg-[#ECFDF3] border border-[#ABEFC6] text-[#067647] px-4 py-3 rounded-lg text-sm">
          {toast}
        </div>
      )}

      {error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      ) : !team || !roles ? (
        <div className="py-24 text-center text-[13px] text-[#6B6A6A]">جاري التحميل...</div>
      ) : (
        <>
          <TeamTable
            team={team}
            canManage={canManage}
            myId={me?.userId ?? null}
            onEdit={(member) => {
              setToast(null)
              setEditing(member)
            }}
            onResetTwoStep={async (member) => {
              const name = member.name || member.email || member.phone || member.id
              const reason = window.prompt(
                `إعادة ضبط التحقق بخطوتين لـ “${name}”؟ سيُطلب منه إعداده من جديد عند دخوله التالي. اكتب السبب (يُحفظ في سجل العمليات):`,
              )
              if (reason === null) return
              setToast(null)
              try {
                await resetAdminTwoStep(member.id, reason)
                setToast(`تمت إعادة ضبط التحقق بخطوتين لـ “${name}”.`)
                load()
              } catch (err) {
                setError(errorMessage(err, 'تعذرت إعادة ضبط التحقق بخطوتين.'))
              }
            }}
          />
          <RolesList roles={roles} />
        </>
      )}

      {editing && roles && (
        <EditRolesDialog
          member={editing}
          roles={roles}
          onClose={() => setEditing(null)}
          onSaved={(name) => {
            setEditing(null)
            setToast(`تم تحديث أدوار “${name}” بنجاح.`)
            load()
          }}
        />
      )}
    </div>
  )
}

function TeamTable({
  team,
  canManage,
  myId,
  onEdit,
  onResetTwoStep,
}: {
  team: AdminTeamMember[]
  canManage: boolean
  myId: string | null
  onEdit: (member: AdminTeamMember) => void
  onResetTwoStep: (member: AdminTeamMember) => void
}) {
  if (team.length === 0) {
    return (
      <div className="bg-white border border-[#ECECEC] rounded-2xl py-24 flex flex-col items-center text-center">
        <div className="size-16 rounded-2xl bg-[#F8FAFC] border border-[#ECECEC] flex items-center justify-center mb-4">
          <UsersRound className="w-8 h-8 stroke-[1.5] text-[#111111]" />
        </div>
        <h3 className="text-[18px] font-bold text-[#111111] mb-1.5">لا يوجد مشرفون</h3>
      </div>
    )
  }
  return (
    <div className="bg-white border border-[#ECECEC] rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#ECECEC] text-[15px] font-bold text-[#15304D]">
        المشرفون ({team.length})
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#ECECEC] text-[12px] font-bold text-[#6B6A6A]">
              <th className="p-4">المشرف</th>
              <th className="p-4">الأدوار</th>
              <th className="p-4">آخر دخول</th>
              <th className="p-4">التحقق بخطوتين</th>
              {canManage && <th className="p-4" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECECEC] text-[13px] text-[#111111]">
            {team.map((member) => (
              <tr key={member.id}>
                <td className="p-4">
                  <div className="font-bold">{member.name || member.email || member.phone || member.id}</div>
                  <div className="text-[12px] text-[#6B6A6A]" dir="ltr">
                    {member.email ?? member.phone ?? ''}
                  </div>
                  {!member.isAdmin && (
                    <div className="text-[12px] text-[#B42318]">لم يعد مشرفاً</div>
                  )}
                </td>
                <td className="p-4">
                  {member.roles.length === 0 ? (
                    <span className="text-[#B42318]">بلا دور: لا يفتح أي صفحة</span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {member.roles.map((role) => (
                        <span
                          key={role.key}
                          className={`px-2.5 py-1 rounded-full text-[12px] font-semibold ${
                            role.key === 'owner'
                              ? 'bg-primary text-white'
                              : 'bg-[#F8FAFC] border border-[#ECECEC] text-[#111111]'
                          }`}
                        >
                          {role.name}
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                <td className="p-4 text-[#6B6A6A]">{formatDateTime(member.lastSignInAt)}</td>
                <td className="p-4">
                  {member.twoStepEnabled ? (
                    <span className="text-[#067647] font-semibold">مفعّل</span>
                  ) : (
                    <span className="text-[#6B6A6A]">غير مفعّل</span>
                  )}
                </td>
                {canManage && (
                  <td className="p-4">
                    {member.isAdmin && (
                      <button
                        type="button"
                        onClick={() => onEdit(member)}
                        className="h-9 px-3 rounded-xl border border-[#ECECEC] text-[13px] font-semibold hover:bg-[#F8F9FA]"
                      >
                        تعديل الأدوار
                      </button>
                    )}
                    {member.isAdmin && member.twoStepEnabled && member.id !== myId && (
                      <button
                        type="button"
                        onClick={() => onResetTwoStep(member)}
                        className="h-9 px-3 ms-2 rounded-xl border border-[#ECECEC] text-[13px] font-semibold text-[#B42318] hover:bg-red-50"
                      >
                        إعادة ضبط التحقق بخطوتين
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function RolesList({ roles }: { roles: AdminRolesResponse }) {
  const labels = useMemo(
    () => new Map(roles.permissions.map((p) => [p.key, p])),
    [roles.permissions],
  )
  return (
    <div className="bg-white border border-[#ECECEC] rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#ECECEC] text-[15px] font-bold text-[#15304D]">
        الأدوار وصلاحياتها
      </div>
      <div className="divide-y divide-[#ECECEC]">
        {roles.roles.map((role) => {
          const byArea = new Map<string, AdminPermission[]>()
          for (const key of role.permissions) {
            const info = labels.get(key)
            if (!info) continue
            const list = byArea.get(info.area) ?? []
            list.push(key)
            byArea.set(info.area, list)
          }
          return (
            <div key={role.key} className="p-4 space-y-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span className="text-[14px] font-bold text-[#111111]">{role.name}</span>
                <span className="text-[12px] text-[#6B6A6A]">
                  ({role.holders} {role.holders === 1 ? 'مشرف' : 'مشرفين'})
                </span>
              </div>
              <p className="text-[13px] text-[#6B6A6A]">{role.description}</p>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {[...byArea.entries()].map(([area, keys]) => (
                  <div key={area} className="text-[12px]">
                    <span className="font-bold text-[#111111]">{AREA_LABEL[area] ?? area}: </span>
                    {keys.map((key, i) => {
                      const info = labels.get(key)
                      return (
                        <span key={key} className={info?.sensitive ? 'text-[#B42318] font-semibold' : 'text-[#6B6A6A]'}>
                          {info?.label ?? key}
                          {i < keys.length - 1 ? '، ' : ''}
                        </span>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      <div className="px-4 py-3 border-t border-[#ECECEC] text-[12px] text-[#6B6A6A]">
        الصلاحيات الحساسة بالأحمر (الحذف، التصدير، تنفيذ البلاغات، مفاتيح الميزات، إسناد الأدوار).
      </div>
    </div>
  )
}

function EditRolesDialog({
  member,
  roles,
  onClose,
  onSaved,
}: {
  member: AdminTeamMember
  roles: AdminRolesResponse
  onClose: () => void
  onSaved: (name: string) => void
}) {
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(member.roles.map((r) => r.key)),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const name = member.name || member.email || member.phone || member.id

  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      await setAdminRoles(member.id, [...selected])
      onSaved(name)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" dir="rtl">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl flex flex-col max-h-[90vh] font-['Cairo']">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#ECECEC]">
          <h3 className="text-[16px] font-bold text-[#111111]">أدوار “{name}”</h3>
          <button type="button" onClick={onClose} className="text-[#6B6A6A] hover:text-[#111111]" aria-label="إغلاق">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-5 py-4 space-y-2 overflow-y-auto">
          {roles.roles.map((role) => (
            <label
              key={role.key}
              className="flex items-start gap-3 p-3 rounded-xl border border-[#ECECEC] cursor-pointer hover:bg-[#F8F9FA]"
            >
              <input
                type="checkbox"
                checked={selected.has(role.key)}
                onChange={() => toggle(role.key)}
                className="mt-1 accent-primary"
              />
              <span>
                <span className="block text-[14px] font-bold text-[#111111]">{role.name}</span>
                <span className="block text-[12px] text-[#6B6A6A]">{role.description}</span>
              </span>
            </label>
          ))}
          {selected.size === 0 && (
            <p className="text-[12px] text-[#B42318]">بلا دور لن يفتح هذا المشرف أي صفحة.</p>
          )}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-[13px]">
              {error}
            </div>
          )}
        </div>
        <div className="flex items-center justify-start gap-2 px-5 py-4 border-t border-[#ECECEC]">
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="h-10 px-4 rounded-xl bg-primary text-white text-[13px] font-bold hover:bg-primary-dark disabled:opacity-60 flex items-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            حفظ الأدوار
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl border border-[#ECECEC] text-[13px] font-semibold hover:bg-[#F8F9FA]"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  )
}
