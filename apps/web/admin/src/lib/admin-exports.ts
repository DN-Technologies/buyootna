import { api } from './api'

// /admin/exports (apps/api features/admin/exports)
export type ExportDataset = 'users' | 'audit'
export type ExportStatus = 'PENDING' | 'RUNNING' | 'READY' | 'FAILED' | 'EXPIRED'

export interface ExportJob {
  id: string
  dataset: ExportDataset
  title: string
  filters: Record<string, unknown>
  status: ExportStatus
  rowCount: number | null
  bytes: number | null
  error: string | null
  createdAt: string
  finishedAt: string | null
  expiresAt: string | null
  downloadCount: number
  lastDownloadedAt: string | null
  requestedBy: { id: string; name: string | null }
  mine: boolean
  canDownload: boolean
}

export interface ExportJobsPage {
  data: ExportJob[]
  meta: { total: number; currentPage: number; limit: number; totalPages: number }
}

export const requestExport = (dataset: ExportDataset, filters: Record<string, unknown>) =>
  api.post<ExportJob>('/admin/exports', { dataset, filters }).then((r) => r.data)
export const fetchExports = (page = 1, all = false) =>
  api.get<ExportJobsPage>('/admin/exports', { params: { page, limit: 20, ...(all ? { all: true } : {}) } }).then((r) => r.data)
export const fetchExportLink = (id: string) =>
  api.get<{ url: string; expiresAt: string }>(`/admin/exports/${id}/link`).then((r) => r.data)
