import { api } from './api'

export interface UpdatePropertyInput {
  isHidden?: boolean
  isFeatured?: boolean
  featuredUntil?: string
  status?: 'DRAFT' | 'ACTIVE' | 'REJECTED' | 'EXPIRED' | 'CLOSED'
  // D33: kept in the log, and sent to the owner on the ticked channels
  reason?: string
  notifyEmail?: boolean
  notifyApp?: boolean
}

export async function updateProperty(propertyId: string, data: UpdatePropertyInput) {
  const res = await api.patch(`/admin/properties/${propertyId}`, data)
  return res.data
}
