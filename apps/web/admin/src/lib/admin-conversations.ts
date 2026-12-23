import { api } from './api'

// GET /admin/analytics/conversations and /admin/conversations
// (apps/api features/admin/analytics/conversations). Metadata only.
export type ConversationSource = 'listing' | 'request' | 'story' | 'direct'
type Counts = Record<ConversationSource, number>
type Made = { made: number; accepted: number }

export interface AdminConversationsOverview {
  from: string
  to: string
  replyHours: number
  started: { current: number; previous: number; changePct: number | null; bySource: { current: Counts; previous: Counts } }
  messages: { current: number; previous: number; changePct: number | null }
  proposals: {
    offers: { current: Made; previous: Made }
    appointments: { current: Made; previous: Made }
  }
  days: ({ day: string; messages: number; media: number } & Counts)[]
  businessesTotal: number
  businesses: {
    identityId: string
    userId: string
    type: 'COMPANY' | 'OFFICE' | 'PROVIDER'
    name: string | null
    received: number
    replied: number
    replyRate24h: number | null
    medianFirstReplyHours: number | null
    unanswered: number
  }[]
}

export interface AdminConversationRow {
  id: string
  createdAt: string
  source: ConversationSource
  propertyId: string | null
  requestId: string | null
  messages: number
  attachments: number
  proposals: number
  lastMessageAt: string | null
  participants: { identityId: string; userId: string; type: string; name: string | null }[]
}

export const fetchConversationsOverview = (params: { from?: string; to?: string }) =>
  api.get<AdminConversationsOverview>('/admin/analytics/conversations', { params }).then((r) => r.data)

export const fetchConversations = (params: { page?: number; limit?: number; identityId?: string }) =>
  api
    .get<{ data: AdminConversationRow[]; meta: { total: number; currentPage: number; totalPages: number } }>(
      '/admin/conversations',
      { params },
    )
    .then((r) => r.data)
