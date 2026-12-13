import { BackendInvoiceStatus } from './admin-invoices'

export const INVOICE_STATUS_LABEL: Record<BackendInvoiceStatus, string> = {
  PAID: 'مدفوعة',
  PENDING: 'قيد الانتظار',
  OVERDUE: 'متأخرة',
  CANCELLED: 'ملغية',
}

// Figma 5634:107656: مدفوعة green, ملغية red, the rest grey
export const INVOICE_STATUS_STYLE: Record<BackendInvoiceStatus, string> = {
  PAID: 'bg-[#E5FFE8] text-[#018B1B]',
  PENDING: 'bg-[#FFF9DA] text-[#B97500]',
  OVERDUE: 'bg-[#EDEDED] text-[#344054]',
  CANCELLED: 'bg-[#FEF3F2] text-[#9C1E28]',
}
