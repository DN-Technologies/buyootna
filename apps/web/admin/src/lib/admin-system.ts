import { api } from './api'

// GET /admin/system/* (apps/api features/admin/system)
export type HealthStatus = 'ok' | 'warn' | 'down'

export interface SystemHealth {
  status: HealthStatus
  checkedAt: string
  version: { commit: string | null; builtAt: string | null; environment: string; node: string; startedAt: string }
  checks: { key: string; label: string; status: HealthStatus; detail: string; latencyMs?: number }[]
}

export type JobState = 'ok' | 'failed' | 'running' | 'stuck' | 'never'

export interface JobRunRow {
  id: string
  startedAt: string
  finishedAt: string | null
  durationMs: number | null
  status: 'RUNNING' | 'OK' | 'FAILED'
  rowsAffected: number | null
  error: string | null
}

export interface JobSummary {
  job: string
  cron: string | null
  timeZone: string | null
  scheduled: boolean
  state: JobState
  lastRun: JobRunRow | null
  lastFailure: JobRunRow | null
  runs24h: number
  failures24h: number
  avgMs24h: number | null
}

export interface RouteRow {
  route: string
  requests: number
  errors4xx: number
  errors5xx: number
  p50Ms: number | null
  p95Ms: number | null
}

export interface SystemTraffic {
  hours: number
  bucketMinutes: number
  totals: { requests: number; errors4xx: number; errors5xx: number; minutesWithTraffic: number }
  lastHour: { requests: number; clientErrors: number; serverErrors: number; p50Ms: number | null; p95Ms: number | null }
  series: { at: string; requests: number; errors4xx: number; errors5xx: number; p95Ms: number | null }[]
  slowestRoutes: RouteRow[]
  failingRoutes: RouteRow[]
}

export const fetchSystemHealth = () => api.get<SystemHealth>('/admin/system/health').then((r) => r.data)
export const fetchSystemJobs = () =>
  api.get<{ checkedAt: string; jobs: JobSummary[] }>('/admin/system/jobs').then((r) => r.data)
export const fetchJobRuns = (job: string) =>
  api.get<{ job: string; runs: JobRunRow[] }>(`/admin/system/jobs/${encodeURIComponent(job)}/runs`).then((r) => r.data)
export const fetchSystemTraffic = (hours = 24) =>
  api.get<SystemTraffic>('/admin/system/traffic', { params: { hours } }).then((r) => r.data)
