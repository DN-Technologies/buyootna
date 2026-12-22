import { api } from './api'

/** POST /admin/session's answer: the portal's own 8-hour token. */
export interface PortalSession {
  access_token: string
  expiresAt: string
  twoStep: boolean
  twoStepRequired: boolean
}

export interface TwoStepStatus {
  enabled: boolean
  enabledAt: string | null
  backupCodesLeft: number
  requiredFrom: string | null
  requiredNow: boolean
}

/**
 * After the password: swap the app's token (passed here, not stored yet)
 * for the portal's. With 2-step on, the server answers 400
 * ADMIN_TWO_STEP_CODE_NEEDED until the code is sent.
 */
export async function startPortalSession(
  appToken: string,
  code?: string,
): Promise<PortalSession> {
  const res = await api.post<PortalSession>(
    '/admin/session',
    code ? { code } : {},
    { headers: { Authorization: `Bearer ${appToken}` } },
  )
  return res.data
}

export async function fetchTwoStepStatus(): Promise<TwoStepStatus> {
  return (await api.get<TwoStepStatus>('/admin/two-step')).data
}

export async function startTwoStepSetup(): Promise<{ secret: string; otpauthUrl: string }> {
  return (await api.post('/admin/two-step/setup')).data
}

export async function confirmTwoStep(
  code: string,
): Promise<{ backupCodes: string[]; session: PortalSession }> {
  return (await api.post('/admin/two-step/confirm', { code })).data
}

export async function renewBackupCodes(code: string): Promise<{ backupCodes: string[] }> {
  return (await api.post('/admin/two-step/backup-codes', { code })).data
}

export async function resetAdminTwoStep(userId: string, reason: string): Promise<void> {
  await api.delete(`/admin/team/${encodeURIComponent(userId)}/two-step`, {
    data: { reason },
  })
}

export function errorCode(err: unknown): string | undefined {
  const code = (err as { response?: { data?: { code?: unknown } } })?.response?.data?.code
  return typeof code === 'string' ? code : undefined
}

export function errorMessage(err: unknown, fallback: string): string {
  const msg = (err as { response?: { data?: { message?: unknown } } })?.response?.data?.message
  if (Array.isArray(msg)) return msg.join('، ')
  if (typeof msg === 'string' && msg) return msg
  return fallback
}
