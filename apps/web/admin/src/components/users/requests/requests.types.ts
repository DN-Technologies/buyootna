export interface RequestClientInfo {
  name: string
  joinedDateLabel?: string
  previousOffers?: number
  rating?: number | null
  avatarUrl?: string | null
  phone?: string | null
  whatsapp?: string | null
}

export type RequestStatus = 'pending' | 'responded' | 'accepted' | 'rejected'

export interface RequestItem {
  id: string
  code: string
  title: string
  type: 'private' | 'public'
  clientName: string
  submitter?: string
  status: RequestStatus
  date: string
  offersCount?: number
  description?: string
  location?: string
  priceRange?: string | null
  serviceType?: string | null
  images?: string[]
  client?: RequestClientInfo
  // Raw times, for «منذ ساعتين» and «آخر تحديث»
  createdAt?: string
  updatedAt?: string | null
  // «مجال التخصص» is serviceType (the category); «نوع الخدمة» the offer type
  offerType?: string | null
  targetCompany?: RequestCompany | null
  offerCompanies?: RequestCompany[]
}

export interface RequestCompany {
  identityId: string
  userId: string
  name: string
  services: string | null
}

export type UserRequestItem = RequestItem

export const STATUS_LABELS: Record<RequestStatus, string> = {
  pending: 'قيد الانتظار',
  responded: 'تم الرد',
  accepted: 'مقبولة',
  rejected: 'مرفوضة',
}

// Figma 5634:106805 / 106836 / 106853 / 9051:57148
export const STATUS_STYLES: Record<RequestStatus, string> = {
  pending: 'bg-[#FFF9DA] text-[#B97500]',
  responded: 'bg-[#EFF8FF] text-[#1849A9]',
  accepted: 'bg-[#E5FFE8] text-[#018B1B]',
  rejected: 'bg-[#FEF3F2] text-[#9C1E28]',
}
