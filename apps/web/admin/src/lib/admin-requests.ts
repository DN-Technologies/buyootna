import { api } from './api'

export type BackendRequestStatus =
  'pending' | 'responded' | 'accepted' | 'rejected'
export type BackendRequestScope = 'company' | 'public'

export interface AdminRequestClient {
  name: string
  joinedDate: string
  previousOffers: number
  rating: number | null
  avatarUrl?: string | null
  phone?: string | null
  whatsapp?: string | null
  isVerified?: boolean
}

export interface AdminRequestRow {
  id: string
  clientIdentityId: string
  title: string
  clientName: string
  requestNumber: string
  category?: string | null
  priceRange?: string | null
  location: string
  attachmentsCount: number
  offerType?: string | null
  images: string[]
  latitude?: number | null
  longitude?: number | null
  description: string
  status: BackendRequestStatus
  scope: BackendRequestScope
  createdAt: string
  client: AdminRequestClient
  // Admin extras (Figma 5634:106684 / 110224)
  updatedAt?: string | null
  offersCount?: number
  targetCompany?: AdminRequestCompany | null
  offerCompanies?: (AdminRequestCompany & { offerStatus: string })[]
}

export interface AdminRequestCompany {
  identityId: string
  userId: string
  name: string
  services: string | null
}

export async function fetchUserRequests(
  userId: string,
  identityId?: string,
): Promise<AdminRequestRow[]> {
  const res = await api.get(`/admin/users/${userId}/requests`, {
    params: { identityId },
  })
  return res.data
}

// «فواتير الخدمات»: the invoices companies sent to the persona (Figma 5634:106914)
export interface AdminServiceInvoice {
  id: string
  invoiceNo: string
  title: string
  clientName: string
  clientType: string
  clientNo: string | null
  clientLocation: string | null
  project: string | null
  warrantyMonths: string | null
  issueDate: string
  dueDate: string | null
  paymentStatus: 'PAID' | 'OVERDUE' | 'PENDING' | 'CANCELLED'
  paidAt: string | null
  items: { name: string; qty: number; price: number }[]
  subtotal: number
  discount: number
  total: number
  company: { name: string; logoUrl: string | null; specialty: string | null }
}

export async function fetchUserServiceInvoices(
  userId: string,
  identityId?: string,
): Promise<AdminServiceInvoice[]> {
  const res = await api.get(`/admin/users/${userId}/service-invoices`, {
    params: { identityId },
  })
  return res.data
}
