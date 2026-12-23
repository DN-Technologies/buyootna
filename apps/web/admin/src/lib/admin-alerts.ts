import { api } from './api'

// /admin/alerts/* (apps/api features/admin/alerts)
export interface AlertRule {
  key: string
  title: string
  description: string
  thresholdLabel: string | null
  defaultThreshold: number | null
  minThreshold: number | null
  maxThreshold: number | null
  everyMinutes: number
  available: boolean
  unavailableReason?: string
  enabled: boolean
  threshold: number | null
  changedAt: string | null
  open: number
}

export interface AlertEvent {
  id: string
  ruleKey: string
  title: string
  subject: string
  summary: string
  value: number | null
  firedAt: string
  lastSeenAt: string
  resolvedAt: string | null
  notifiedAt: string | null
  ackAt: string | null
  ackBy: { id: string; name: string | null } | null
}

export type AlertEventState = 'open' | 'resolved' | 'all'

export interface AlertEventsPage {
  data: AlertEvent[]
  meta: { total: number; currentPage: number; limit: number; totalPages: number }
}

export const fetchAlertRules = () =>
  api.get<{ rules: AlertRule[] }>('/admin/alerts/rules').then((r) => r.data.rules)
export const updateAlertRule = (key: string, body: { enabled?: boolean; threshold?: number | null }) =>
  api.patch<AlertRule>(`/admin/alerts/rules/${encodeURIComponent(key)}`, body).then((r) => r.data)
export const fetchAlertEvents = (state: AlertEventState, page = 1) =>
  api.get<AlertEventsPage>('/admin/alerts/events', { params: { state, page, limit: 20 } }).then((r) => r.data)
export const acknowledgeAlert = (id: string) => api.post(`/admin/alerts/events/${id}/ack`).then((r) => r.data)
export const evaluateAlertsNow = () => api.post('/admin/alerts/evaluate').then((r) => r.data)
