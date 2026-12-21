import type { IdentityType } from '@/shared/store/useAuthStore';

export interface ChatStarterContext {
  // Who I am in this chat
  me?: IdentityType | null;
  // What the chat is about
  about: 'property' | 'request' | null;
}

/**
 * First messages to suggest in a chat with no messages yet. A tap puts
 * one in the message box to edit, never sends it. A business is the one
 * answering; a person is the one asking.
 */
export function chatStarters({ me, about }: ChatStarterContext): string[] {
  const business = me === 'COMPANY' || me === 'OFFICE';
  if (about === 'property') {
    return business
      ? [
          'مرحباً، شكراً لاهتمامك بالعقار',
          'العقار ما زال متاحاً، كيف أقدر أساعدك؟',
          'متى يناسبك موعد المعاينة؟',
        ]
      : [
          'هل العقار ما زال متاحاً؟',
          'هل السعر قابل للتفاوض؟',
          'متى يمكنني معاينة العقار؟',
          'أريد تفاصيل أكثر عن الموقع',
        ];
  }
  if (about === 'request') {
    return business
      ? [
          'مرحباً، اطلعت على طلبك ويسعدنا مساعدتك',
          'متى يناسبك أن نتواصل؟',
          'أحتاج بعض التفاصيل لأرسل لك عرضاً',
        ]
      : [
          'مرحباً، هل اطلعت على طلبي؟',
          'متى يمكنكم البدء؟',
          'كم التكلفة التقريبية؟',
        ];
  }
  return business
    ? ['مرحباً، كيف أقدر أساعدك؟', 'شكراً لتواصلك معنا']
    : [
        'مرحباً، أريد الاستفسار عن عقار',
        'ما الخدمات التي تقدمونها؟',
        'متى يمكنني زيارتكم؟',
      ];
}
