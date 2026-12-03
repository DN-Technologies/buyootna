'use client'

import { useEffect, useState } from 'react'
import { ToggleRight } from 'lucide-react'

import PageHeader from '@/components/PageHeader'
import {
  createFeatureFlag,
  FeatureFlag,
  FeatureFlagChanges,
  FeatureFlagState,
  FLAG_STATE_LABEL,
  fetchFeatureFlags,
  updateFeatureFlag,
} from '@/lib/admin-feature-flags'

const STATES: FeatureFlagState[] = ['OFF', 'TESTERS', 'PERCENT', 'ON']
const KEY_PATTERN = /^[a-z][a-z0-9-]{1,49}$/

const parseIds = (text: string) =>
  text
    .split(/[\s,]+/)
    .map((id) => id.trim())
    .filter(Boolean)

/**
 * «مفاتيح الميزات»: switch features on and off in THIS environment without
 * a deploy or an app release (docs/architecture/feature-flags.md). The
 * development and production admin panels each change their own server's
 * flags. Every change is audit-logged.
 */
export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<FeatureFlag[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [newKey, setNewKey] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    fetchFeatureFlags()
      .then(setFlags)
      .catch(() => setError('تعذر تحميل المفاتيح.'))
  }, [])

  const replace = (flag: FeatureFlag) =>
    setFlags((list) => (list ?? []).map((f) => (f.key === flag.key ? flag : f)))

  const save = async (key: string, changes: FeatureFlagChanges) => {
    setBusy(key)
    setError(null)
    try {
      replace(await updateFeatureFlag(key, changes))
    } catch {
      setError('تعذر حفظ التغيير.')
    } finally {
      setBusy(null)
    }
  }

  const create = async () => {
    const key = newKey.trim()
    if (!KEY_PATTERN.test(key)) {
      setError('المفتاح: حروف إنجليزية صغيرة وأرقام وشرطات، ويبدأ بحرف (2-50).')
      return
    }
    setBusy('__new')
    setError(null)
    try {
      const flag = await createFeatureFlag(key, newDescription.trim())
      setFlags((list) => [...(list ?? []), flag].sort((a, b) => a.key.localeCompare(b.key)))
      setNewKey('')
      setNewDescription('')
    } catch {
      setError('تعذر إنشاء المفتاح (قد يكون موجوداً).')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-6 text-right font-['Cairo']" dir="rtl">
      <PageHeader
        breadcrumbs={['الرئيسية', 'مفاتيح الميزات']}
        title="مفاتيح الميزات"
        subtitle="تشغيل الميزات وإيقافها في هذه البيئة دون نشر أو تحديث للتطبيق. المفتاح الجديد متوقف، والمفتاح غير الموجود متوقف دائماً."
      />

      {error && <p className="text-[14px] font-medium text-red-600">{error}</p>}

      <div className="flex flex-col gap-3 rounded-2xl border border-[#ECECEC] bg-white p-5 md:flex-row md:items-end">
        <label className="flex flex-1 flex-col gap-2">
          <span className="text-[13px] font-bold text-[#111111]">المفتاح</span>
          <input
            dir="ltr"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value.toLowerCase())}
            placeholder="company-clients-v2"
            className="h-10 rounded-xl border border-[#ECECEC] px-3 text-left text-[14px] outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-[2] flex-col gap-2">
          <span className="text-[13px] font-bold text-[#111111]">الوصف</span>
          <input
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="ما الذي يشغّله هذا المفتاح"
            className="h-10 rounded-xl border border-[#ECECEC] px-3 text-[14px] outline-none focus:border-primary"
          />
        </label>
        <button
          type="button"
          disabled={!newKey.trim() || busy === '__new'}
          onClick={() => void create()}
          className="h-10 rounded-xl bg-primary px-6 text-[13px] font-bold text-white disabled:opacity-40"
        >
          إضافة مفتاح
        </button>
      </div>

      {flags === null && !error && <p className="text-[14px] text-[#6B6A6A]">جارٍ التحميل…</p>}
      {flags?.length === 0 && (
        <p className="text-[14px] text-[#6B6A6A]">لا توجد مفاتيح بعد.</p>
      )}

      <div className="flex flex-col gap-4">
        {flags?.map((flag) => (
          <FlagCard key={flag.key} flag={flag} busy={busy === flag.key} onSave={save} />
        ))}
      </div>
    </div>
  )
}

function FlagCard({
  flag,
  busy,
  onSave,
}: {
  flag: FeatureFlag
  busy: boolean
  onSave: (key: string, changes: FeatureFlagChanges) => Promise<void>
}) {
  const [percent, setPercent] = useState(String(flag.percent))
  const [testers, setTesters] = useState(flag.testerUserIds.join('\n'))

  useEffect(() => {
    setPercent(String(flag.percent))
    setTesters(flag.testerUserIds.join('\n'))
  }, [flag])

  const percentValue = Number(percent)
  const percentValid = Number.isInteger(percentValue) && percentValue >= 0 && percentValue <= 100
  const testersChanged = parseIds(testers).join(',') !== flag.testerUserIds.join(',')
  const percentChanged = percentValid && percentValue !== flag.percent

  return (
    <div
      data-testid={`flag-${flag.key}`}
      className="flex flex-col gap-4 rounded-2xl border border-[#ECECEC] bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-2 text-[16px] font-bold text-[#111111]" dir="ltr">
            <ToggleRight className="size-4 text-primary" />
            {flag.key}
          </span>
          {flag.description && <span className="text-[13px] text-[#6B6A6A]">{flag.description}</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {STATES.map((state) => (
            <button
              key={state}
              type="button"
              disabled={busy || flag.state === state}
              onClick={() => void onSave(flag.key, { state })}
              className={
                flag.state === state
                  ? 'h-9 rounded-xl bg-primary px-4 text-[13px] font-bold text-white'
                  : 'h-9 rounded-xl border border-[#ECECEC] px-4 text-[13px] font-bold text-[#111111] disabled:opacity-40'
              }
            >
              {FLAG_STATE_LABEL[state]}
            </button>
          ))}
        </div>
      </div>

      {(flag.state === 'TESTERS' || flag.state === 'PERCENT') && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-2">
            <span className="text-[13px] font-bold text-[#111111]">
              المختبرون (معرّف المستخدم، واحد في كل سطر)
            </span>
            <textarea
              dir="ltr"
              rows={3}
              value={testers}
              onChange={(e) => setTesters(e.target.value)}
              className="rounded-xl border border-[#ECECEC] p-3 text-left font-mono text-[12px] outline-none focus:border-primary"
            />
            <button
              type="button"
              disabled={busy || !testersChanged}
              onClick={() => void onSave(flag.key, { testerUserIds: parseIds(testers) })}
              className="h-9 self-start rounded-xl bg-primary px-4 text-[13px] font-bold text-white disabled:opacity-40"
            >
              حفظ المختبرين
            </button>
          </label>
          {flag.state === 'PERCENT' && (
            <label className="flex flex-col gap-2">
              <span className="text-[13px] font-bold text-[#111111]">
                النسبة من المستخدمين المسجلين (0-100)
              </span>
              <input
                type="number"
                min={0}
                max={100}
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
                className="h-10 rounded-xl border border-[#ECECEC] px-3 text-[14px] outline-none focus:border-primary"
              />
              <span className="text-[12px] text-[#6B6A6A]">
                الشخص نفسه يبقى ضمن النسبة؛ ورفعها يضيف أشخاصاً دون إخراج أحد.
              </span>
              <button
                type="button"
                disabled={busy || !percentChanged}
                onClick={() => void onSave(flag.key, { percent: percentValue })}
                className="h-9 self-start rounded-xl bg-primary px-4 text-[13px] font-bold text-white disabled:opacity-40"
              >
                حفظ النسبة
              </button>
            </label>
          )}
        </div>
      )}
    </div>
  )
}
