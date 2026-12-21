/** Business Stories F3 «جدولة» (Arabic only for now, kept for translation). */
export const SCHEDULE_TEXT = {
  // Composer
  button: 'جدولة',
  sheetTitle: 'جدولة القصة',
  pickDay: 'اليوم',
  pickHour: 'الساعة',
  pickMinute: 'الدقيقة',
  kuwaitTime: 'بتوقيت الكويت',
  hint: 'تُرفع القصة الآن وتُنشر تلقائياً في الوقت المحدد، ولو كان التطبيق مغلقاً.',
  confirm: (when: string) => `جدولة ${when}`,
  remove: 'النشر الآن بدلاً من ذلك',
  chip: (when: string) => `تُنشر ${when}`,
  publishLabel: 'جدولة القصة',
  scheduled: 'تمت جدولة القصة',
  // Studio «مجدولة»
  section: 'مجدولة',
  sectionHint: 'تُنشر تلقائياً في وقتها، بتوقيت الكويت',
  failedBadge: 'تعذر النشر',
  rowLabel: (when: string) => `قصة مجدولة، ${when}`,
  storyTitle: 'قصة مجدولة',
  failedTitle: 'تعذر نشر القصة',
  failedHint: 'حُذفت القصة. يمكنك إنشاؤها من جديد.',
  changeTime: 'تغيير الوقت',
  cancel: 'إلغاء الجدولة',
  cancelConfirmTitle: 'إلغاء الجدولة؟',
  cancelConfirmBody: 'ستُحذف القصة ولن تُنشر.',
  cancelYes: 'إلغاء الجدولة',
  keep: 'تراجع',
  dismiss: 'إخفاء',
  newStory: 'قصة جديدة',
  cancelled: 'أُلغيت الجدولة',
  moved: 'تم تغيير الوقت',
  failed: 'تعذر الحفظ، حاول مرة أخرى',
  // What it goes out with
  withListing: 'مرتبطة بإعلان',
  withAudience: 'خاصة',
  withPoll: 'استطلاع',
  withQuestions: 'أسئلة',
  withPriceDrop: 'تخفيض السعر',
};

/** Sunday first (0 = Sunday), as Date.getUTCDay(). */
export const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
