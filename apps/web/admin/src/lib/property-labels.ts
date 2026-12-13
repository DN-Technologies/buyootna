import type { AdminUserProperty } from '@/lib/admin-users'

export const typeLabels: Record<string, string> = {
  SALE: 'للبيع',
  RENT: 'للإيجار',
  EXCHANGE: 'للتبديل',
  AUCTION: 'مزاد',
  DEAL: 'صفقة',
}

export const categoryLabels: Record<string, string> = {
  APARTMENT: 'شقة',
  VILLA: 'فيلا',
  LAND: 'أرض',
  COMMERCIAL: 'تجاري',
  OFFICE: 'مكتب',
  SHOP: 'محل',
  BUILDING: 'عمارة',
  FARM: 'مزرعة',
  INDUSTRIAL: 'صناعي',
  JAKHOUR: 'جاخور',
  CHALET: 'شاليه',
  WAREHOUSE: 'مستودع',
  INVESTMENT: 'استثماري',
}

export function formatPrice(price: number | null) {
  if (price == null) return '—'
  return `${new Intl.NumberFormat('en-US').format(price)} د.ك`
}

export function formatArabicDate(date: string) {
  return new Intl.DateTimeFormat('ar', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    calendar: 'gregory',
    numberingSystem: 'latn',
  }).format(new Date(date))
}

export function getAdCode(referenceNumber: number) {
  return `AD${String(referenceNumber).slice(-3).padStart(3, '0')}`
}

export function getAdLabel(property: AdminUserProperty) {
  const typeLabel = typeLabels[property.type] || property.type
  const categoryLabel = categoryLabels[property.category] || property.category
  return `${categoryLabel} ${typeLabel} في ${property.location}`
}

export function getStatusBadge(property: AdminUserProperty) {
  // Figma 5634:106609 cards; «مؤرشف» = ended or closed, as in the app (D29)
  const grey = 'bg-[#F4F8EE] text-[#111111]'
  if (property.status === 'DELETED') {
    return { label: 'محذوف', className: 'bg-[#FEF3F2] text-[#9C1E28]' }
  }
  if (property.isHidden) {
    return { label: 'مخفي', className: grey }
  }
  if (property.isFeatured) {
    return {
      label: 'مميز',
      className: 'bg-gradient-to-l from-[#FF8D28] to-[#FACC15] text-[#111111]',
    }
  }
  switch (property.status) {
    case 'ACTIVE':
      return { label: 'نشط', className: 'bg-[rgba(18,194,129,0.1)] text-[#018B1B]' }
    case 'DRAFT':
      return { label: 'مسودة', className: 'bg-[#F1F5F9] text-[#334155]' }
    case 'REJECTED':
      return { label: 'مرفوض', className: 'bg-[#FEF3F2] text-[#9C1E28]' }
    case 'EXPIRED':
    case 'CLOSED':
      return { label: 'مؤرشف', className: grey }
    default:
      return { label: property.status, className: 'bg-[#F1F5F9] text-[#334155]' }
  }
}
