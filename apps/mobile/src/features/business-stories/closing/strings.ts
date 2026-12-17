import type { StoryPropertyLink } from '@/features/stories/types';

/** Business Stories B6 «تم البيع / تم التأجير» (Arabic only for now). */
export const CLOSED_LABEL: Record<NonNullable<StoryPropertyLink['closed']>, string> = {
  SOLD: 'تم البيع',
  RENTED: 'تم التأجير',
  EXCHANGED: 'تمت المبادلة',
  UNAVAILABLE: 'غير متاح',
};

export const CLOSING_TEXT = {
  askTitle: 'إغلاق الإعلان',
  askHint:
    'سينتقل الإعلان إلى المؤرشفة ولن يظهر في السوق، وتُرفض طلبات المعاينة المنتظرة عليه. يمكنك إعادة نشره لاحقاً.',
  other: 'إغلاق لسبب آخر',
  closed: 'تم إغلاق الإعلان',
  live: (n: number) =>
    n === 1
      ? 'لديك قصة نشطة لهذا الإعلان.'
      : n === 2
        ? 'لديك قصتان نشطتان لهذا الإعلان.'
        : `لديك ${n} ${n <= 10 ? 'قصص نشطة' : 'قصة نشطة'} لهذا الإعلان.`,
  // What keeping them means, by how it was closed
  keptAs: (label: string) => `إذا أبقيتها ستظهر بوسم «${label}» دون أزرار التواصل على الإعلان.`,
  celebrate: 'شارك الخبر مع متابعيك في قصة.',
  announce: (deal: string) => `نشر قصة «${deal}»`,
  keep: 'إبقاء القصص',
  remove: (n: number) => (n === 1 ? 'حذف القصة' : 'حذف القصص'),
  removed: 'تم حذف القصص',
  notNow: 'ليس الآن',
  failed: 'تعذر تنفيذ العملية، حاول مرة أخرى',
};
