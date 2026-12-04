import { api } from './api'

export type FeatureFlagState = 'OFF' | 'TESTERS' | 'PERCENT' | 'ON'

export interface FeatureFlag {
  key: string
  description: string
  state: FeatureFlagState
  percent: number
  testerUserIds: string[]
  createdAt: string
  updatedAt: string
}

export type FeatureFlagChanges = Partial<
  Pick<FeatureFlag, 'description' | 'state' | 'percent' | 'testerUserIds'>
>

export const FLAG_STATE_LABEL: Record<FeatureFlagState, string> = {
  OFF: 'متوقف',
  TESTERS: 'المختبرون فقط',
  PERCENT: 'نسبة من المستخدمين',
  ON: 'مفعّل للجميع',
}

/** Every flag in this environment (each server has its own). */
export async function fetchFeatureFlags(): Promise<FeatureFlag[]> {
  const res = await api.get<FeatureFlag[]>('/admin/feature-flags')
  return res.data
}

export async function createFeatureFlag(key: string, description: string): Promise<FeatureFlag> {
  const res = await api.post<FeatureFlag>('/admin/feature-flags', { key, description })
  return res.data
}

export async function updateFeatureFlag(
  key: string,
  changes: FeatureFlagChanges,
): Promise<FeatureFlag> {
  const res = await api.patch<FeatureFlag>(`/admin/feature-flags/${encodeURIComponent(key)}`, changes)
  return res.data
}
