import type { MatchCriterionKey } from '@/shared/api/listingMatches.service';

/** «عميل مطابق», «عميلان مطابقان», «5 عملاء مطابقين», «12 عميلاً مطابقاً». */
export function matchedClients(n: number): string {
  if (n === 1) return 'عميل مطابق';
  if (n === 2) return 'عميلان مطابقان';
  const rest = n % 100;
  if (rest >= 3 && rest <= 10) return `${n} عملاء مطابقين`;
  return rest >= 11 ? `${n} عميلاً مطابقاً` : `${n} عميل مطابق`;
}

// Business Stories D2 «عملاء مطابقون»: every word the sheet shows
export const MATCHES_TEXT = {
  title: 'عملاء مطابقون',
  intro:
    'عملاء يناسبهم هذا الإعلان، حسب التفضيلات التي سجلتها أو عمليات البحث التي شاركوها معك. لا يصلهم شيء حتى تنشر القصة.',
  score: (matched: number, stated: number) =>
    stated === 1 ? 'شرط واحد من شرط واحد' : `${matched} من ${stated} شروط`,
  recorded: 'من تفضيلات سجلتها',
  shared: 'شاركها العميل',
  selectAll: 'تحديد الكل',
  clearAll: 'إلغاء التحديد',
  best: (shown: number, total: number) => `أفضل ${shown} من ${total}`,
  outsideApp: (n: number) =>
    n === 1
      ? 'ويناسب عميلاً خارج التطبيق لن يرى القصة'
      : `ويناسب ${n} من عملائك خارج التطبيق، ولن يروا القصة`,
  add: (n: number) => (n > 0 ? `إضافة إلى الجمهور (${n})` : 'إضافة إلى الجمهور'),
  remove: 'إزالة من الجمهور',
  met: 'متوفر',
  notMet: 'غير متوفر',
};

export const CRITERION_LABEL: Record<MatchCriterionKey, string> = {
  type: 'نوع العرض',
  location: 'المنطقة',
  category: 'نوع العقار',
  price: 'الميزانية',
  areaSize: 'المساحة',
  beds: 'الغرف',
  baths: 'الحمامات',
  floors: 'الأدوار',
  years: 'سنة الطلب',
};
