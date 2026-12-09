/** Business Stories B3 «حجز معاينة» (Arabic only for now, kept for translation). */
export const VIEWINGS_TEXT = {
  // Viewer
  button: 'حجز معاينة',
  sheetTitle: 'حجز معاينة',
  pickDay: 'اختر اليوم',
  pickTime: 'اختر الوقت',
  kuwaitTime: 'بتوقيت الكويت',
  confirm: (when: string) => `طلب معاينة ${when}`,
  pickFirst: 'اختر موعداً',
  requestHint: 'يصل طلبك إلى صاحب الإعلان في المحادثة ليقبله أو يقترح وقتاً آخر',
  sent: 'تم إرسال طلب المعاينة',
  failed: 'تعذر إرسال الطلب، حاول مرة أخرى',
  noHours: 'لم يحدد صاحب الإعلان أوقات المعاينة بعد',
  noSlots: 'لا توجد مواعيد متاحة خلال الأسبوعين القادمين',
  chatInstead: 'تواصل لتحديد موعد',
  loadFailed: 'تعذر تحميل المواعيد',
  retry: 'إعادة المحاولة',
  // Business settings
  menu: 'أوقات المعاينة',
  hoursTitle: 'أوقات المعاينة',
  hoursHint: 'يختار العملاء موعداً متاحاً من هذه الأوقات، ويصلك الطلب في المحادثة لتقبله.',
  slotLength: 'مدة المعاينة',
  minutes: (n: number) => `${n} دقيقة`,
  from: 'من',
  to: 'إلى',
  off: 'مغلق',
  save: 'حفظ',
  saved: 'تم حفظ أوقات المعاينة',
  saveFailed: 'تعذر الحفظ',
  endBeforeStart: 'وقت النهاية يجب أن يكون بعد البداية',
};

/** Sunday first, like the API (0 = Sunday). */
export const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export const SLOT_LENGTHS = [15, 30, 45, 60, 90, 120];

/** «16:30» from minutes after midnight. */
export function clock(minute: number): string {
  const h = Math.floor(minute / 60) % 24;
  const m = minute % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const KUWAIT_OFFSET_MS = 3 * 60 * 60 * 1000;

/** A slot's Kuwait clock time («16:30»), whatever the phone's zone. */
export function slotClock(iso: string): string {
  const local = new Date(new Date(iso).getTime() + KUWAIT_OFFSET_MS);
  return clock(local.getUTCHours() * 60 + local.getUTCMinutes());
}

/** «الثلاثاء 8/12» for a day of the strip. */
export function dayLabel(date: string, weekday: number): string {
  const [, month, day] = date.split('-').map(Number);
  return `${WEEKDAYS[weekday]} ${day}/${month}`;
}
