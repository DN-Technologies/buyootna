import type { DetailsTopic } from '@/shared/api/storyInterest.service';

/** Business Stories C2 «اطلب تفاصيل» (Arabic only for now). */
export const DETAILS_TEXT = {
  button: 'اطلب تفاصيل',
  title: 'اطلب تفاصيل',
  hint: 'يصل طلبك إلى محادثتك مع الشركة مع الإعلان والقصة',
  name: 'الاسم',
  phone: 'رقم التواصل',
  sharePhone: 'إظهار رقمي للشركة',
  noPhone: 'لا يوجد رقم في حسابك',
  wants: 'ماذا تريد أن تعرف؟',
  note: 'ملاحظة (اختياري)',
  notePlaceholder: 'اكتب سؤالك…',
  send: 'إرسال الطلب',
  sent: 'تم إرسال طلبك',
  failed: 'تعذر إرسال الطلب، حاول مرة أخرى',
  topics: {
    PRICE: 'السعر',
    LOCATION: 'الموقع',
    VIEWING: 'المعاينة',
    OTHER: 'أخرى',
  } satisfies Record<DetailsTopic, string>,
};

export const DETAILS_TOPICS: DetailsTopic[] = ['PRICE', 'LOCATION', 'VIEWING', 'OTHER'];
export const DETAILS_NOTE_MAX = 300;
