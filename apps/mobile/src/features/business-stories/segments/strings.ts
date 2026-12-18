import type { SegmentField } from '@/shared/api/segments.service';

// Business Stories A2 «شرائح ذكية»: every word the screens show
export const SEGMENTS_TEXT = {
  title: 'الشرائح الذكية',
  entry: 'الشرائح',
  intro:
    'الشريحة مجموعة من عملائك تحددها بشروط، وتتحدث وحدها مع تغير بياناتهم. أرسل لها قصة من «الجمهور».',
  empty: 'لا توجد شرائح بعد',
  create: 'شريحة جديدة',
  newTitle: 'شريحة جديدة',
  editTitle: 'تعديل الشريحة',
  name: 'اسم الشريحة',
  namePlaceholder: 'مثال: مشترون في الفروانية',
  match: 'العملاء الذين يطابقون',
  all: 'كل الشروط',
  any: 'أي شرط',
  conditions: 'الشروط',
  addCondition: '+ إضافة شرط',
  noConditions: 'أضف شرطاً واحداً على الأقل',
  count: (n: number) =>
    n === 0 ? 'لا يطابقها أحد الآن' : n === 1 ? 'يطابقها عميل واحد الآن' : `يطابقها ${n} عملاء الآن`,
  outsideApp: (n: number) => (n === 1 ? 'وعميل خارج التطبيق لن يرى القصص' : `و${n} عملاء خارج التطبيق لن يروا القصص`),
  zeroWarning: 'لا يطابق هذه الشروط أحد الآن. يمكنك حفظها، وستتحدث حين تتغير بيانات عملائك.',
  preferencesNote: 'شروط ما يريده العميل تُقرأ من التفضيلات التي سجلتها ومن عمليات البحث التي شاركها معك.',
  save: 'حفظ الشريحة',
  remove: 'حذف الشريحة',
  removeConfirm: 'سيتم حذف الشريحة. القصص التي أرسلتها لها تبقى لمن وصلتهم.',
  nameRequired: 'اسم الشريحة مطلوب',
  pickField: 'اختر الشرط',
  apply: 'تم',
  from: 'من',
  to: 'إلى',
  deletedList: 'قائمة محذوفة',
  loadFailed: 'تعذر تحميل الشريحة، حاول مرة أخرى',
  members: (n: number) => (n === 1 ? 'عميل واحد' : `${n} عملاء`),
};

/** The condition picker, wanted property first, then the book. */
export const FIELD_LABEL: Record<SegmentField, string> = {
  intent: 'نوع العرض',
  category: 'نوع العقار',
  governorate: 'المحافظة',
  budget: 'الميزانية',
  rooms: 'عدد الغرف',
  status: 'حالة العميل',
  list: 'القائمة',
  engaged: 'تفاعل مع قصصك',
  leadStatus: 'مرحلة الاهتمام',
};
export const FIELD_ORDER: SegmentField[] = [
  'intent',
  'category',
  'governorate',
  'budget',
  'rooms',
  'status',
  'list',
  'engaged',
  'leadStatus',
];

export const INTENT_LABEL = { SALE: 'الشراء', RENT: 'الإيجار', EXCHANGE: 'البدل' } as const;
export const ENGAGED_LABEL = { 7: 'آخر 7 أيام', 30: 'آخر 30 يوماً', 90: 'آخر 90 يوماً' } as const;
