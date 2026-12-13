import type { LeadActivityKind, LeadStatus, ManualLeadStatus } from '@/shared/api/leads.service';

// Business Stories C4 «العملاء المحتملون» (kept in one place for a later
// English version)

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  VIEWED: 'شاهد',
  INTERESTED: 'مهتم',
  CONVERSATION: 'محادثة',
  VIEWING_REQUESTED: 'معاينة',
  QUALIFIED: 'مؤهل',
  CONVERTED: 'تم',
  LOST: 'خسارة',
};

// The stage chip's colours
export const LEAD_STATUS_TONE: Record<LeadStatus, { bg: string; fg: string }> = {
  VIEWED: { bg: '#F5F7F9', fg: '#6B6A6A' },
  INTERESTED: { bg: '#FAF2DB', fg: '#8A6A2F' },
  CONVERSATION: { bg: '#E8EEF6', fg: '#15304D' },
  VIEWING_REQUESTED: { bg: '#E8EEF6', fg: '#15304D' },
  QUALIFIED: { bg: '#E7F5EC', fg: '#1E7A43' },
  CONVERTED: { bg: '#1E7A43', fg: '#FFFFFF' },
  LOST: { bg: '#FDECEC', fg: '#D12121' },
};

// The tabs, in the order a lead moves
export const LEAD_TABS: (LeadStatus | 'ALL')[] = [
  'ALL',
  'INTERESTED',
  'CONVERSATION',
  'VIEWING_REQUESTED',
  'QUALIFIED',
  'CONVERTED',
  'LOST',
];

export const MANUAL_STATUSES: ManualLeadStatus[] = ['QUALIFIED', 'CONVERTED', 'LOST'];

export const MANUAL_STATUS_LABEL: Record<ManualLeadStatus, string> = {
  QUALIFIED: 'مؤهل',
  CONVERTED: 'تم (عميل فعلي)',
  LOST: 'خسارة',
};

export const ACTIVITY_LABEL: Record<LeadActivityKind, string> = {
  INTERESTED: 'ضغط «مهتم» على قصة',
  DETAILS_REQUESTED: 'طلب تفاصيل',
  VIEWING_REQUESTED: 'طلب معاينة',
  MANUAL: 'تغيير الحالة',
  OTHER: 'نشاط',
};

export const LEADS_TEXT = {
  title: 'العملاء المحتملون',
  all: 'الكل',
  tab: (label: string, count: number | undefined) => (count ? `${label} ${count}` : label),
  emptyTitle: 'لا يوجد عملاء محتملون بعد',
  emptyBody: 'يظهر هنا من يضغط «مهتم» أو يطلب تفاصيل من قصصك',
  emptyStage: 'لا يوجد عملاء في هذه المرحلة',
  error: 'تعذر تحميل العملاء المحتملين',
  retry: 'إعادة المحاولة',
  aboutBusiness: 'استفسار عام',
  listingGone: 'الإعلان غير متاح',
  fromStory: (date: string) => `من قصة ${date}`,
  // The lead's page
  leadTitle: 'عميل محتمل',
  history: 'السجل',
  chat: 'محادثة',
  addToClients: 'إضافة للعملاء',
  inClients: 'ملف العميل',
  changeStatus: 'تغيير الحالة',
  added: 'تمت الإضافة إلى قائمة العملاء',
  addFailed: 'تعذرت الإضافة إلى قائمة العملاء',
  chatFailed: 'تعذر بدء المحادثة',
  statusSaved: 'تم تحديث الحالة',
  statusFailed: 'تعذر تحديث الحالة',
  // The status sheet
  current: 'الحالة الحالية',
  pick: 'اختر الحالة الجديدة',
  note: 'ملاحظة',
  notePlaceholder: 'سبب أو ملاحظة (اختياري)',
  lostPlaceholder: 'سبب الخسارة (اختياري)',
  save: 'حفظ التغييرات',
};
