// Business Stories D3 «المطابقة»: every word its screens show

/** «عميل واحد», «عميلان», «5 عملاء», «12 عميلاً». */
export function clients(n: number): string {
  if (n === 1) return 'عميل واحد';
  if (n === 2) return 'عميلان';
  const rest = n % 100;
  if (rest >= 3 && rest <= 10) return `${n} عملاء`;
  return rest >= 11 ? `${n} عميلاً` : `${n} عميل`;
}

export const INSIGHTS_TEXT = {
  title: 'المطابقة',
  entryTitle: 'المطابقة',
  entryBody: 'أي إعلاناتك يناسب عملاءك، وكيف تفاعلوا مع القصص المرسلة لهم',
  intro: (days: number) =>
    `لكل إعلان: من يناسبه من عملائك الآن، وما حققته القصص التي أرسلتها لعملاء مطابقين خلال آخر ${days} يوماً. أعداد فقط، بلا أسماء.`,
  newest: (n: number) => `تُحسب المطابقة لأحدث ${n} إعلاناً فعالاً`,
  deletedListings: 'إعلانات محذوفة',
  suits: (n: number) => (n > 0 ? `يناسب الآن ${clients(n)}` : 'لا يناسب أحداً من عملائك الآن'),
  closed: 'الإعلان غير متاح الآن',
  byCriterion: 'حسب الشروط',
  ofStated: (met: number, stated: number) => `${met} من ${stated}`,
  stories: (n: number) =>
    n === 1 ? 'قصة واحدة أرسلتها للمطابقين' : `${n} قصص أرسلتها للمطابقين`,
  noStory: 'لم ترسل له قصة لعملاء مطابقين بعد',
  sent: 'أُرسلت إلى',
  viewed: 'شاهدوها',
  interested: 'مهتمون',
  viewings: 'طلبوا معاينة',
  howTo:
    'لترى النتائج: اربط إعلاناً بقصتك، واختر «عملاء مطابقون» في الجمهور، ثم انشرها.',
  emptyTitle: 'لا توجد مطابقات بعد',
  emptyBody:
    'سجّل تفضيلات عملائك أو اطلب منهم مشاركة بحثهم معك، ثم اربط إعلاناً بقصتك واختر «عملاء مطابقون».',
  emptyAction: 'قائمة العملاء',
  error: 'تعذر تحميل المطابقة',
  retry: 'إعادة المحاولة',
};
