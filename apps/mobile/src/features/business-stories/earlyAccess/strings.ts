/** «ساعة» / «ساعتين» / «5 ساعات» / «47 ساعة». */
function hoursPhrase(h: number): string {
  if (h === 1) return 'ساعة';
  if (h === 2) return 'ساعتين';
  if (h >= 3 && h <= 10) return `${h} ساعات`;
  return `${h} ساعة`;
}

/** Business Stories B7 «وصول مبكر» (Arabic only for now, kept for translation). */
export const EARLY_ACCESS_TEXT = {
  sheetTitle: 'وصول مبكر: الجمهور المختار أولاً، ثم نسخة للجميع',
  none: 'لا',
  hours: (h: number) => `${h} ساعة`,
  // Composer chip
  chipOff: 'وصول مبكر: لا',
  chipOn: (h: number) => `وصول مبكر · ${h} ساعة`,
  remove: 'إلغاء الوصول المبكر',
  // Viewer
  exclusive: 'حصري لك',
  forEveryoneIn: (h: number) => `للجميع بعد ${hoursPhrase(h)}`,
  // Studio «مجدولة»
  withEarlyAccess: 'وصول مبكر',
  publicCopy: 'نسخة للجميع (وصول مبكر)',
};
