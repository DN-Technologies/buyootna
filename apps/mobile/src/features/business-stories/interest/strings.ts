/** Business Stories C1 «مهتم» (Arabic only for now, kept for translation). */
export const INTEREST_TEXT = {
  button: 'مهتم',
  buttonOn: 'مهتم، اضغط للتراجع',
  sent: (business: string) => `تم إبلاغ ${business} باهتمامك`,
  withdrawn: 'تم إلغاء الاهتمام',
  failed: 'تعذر إرسال اهتمامك، حاول مرة أخرى',
  tooMany: 'حاولت كثيراً، حاول بعد قليل',
  viewersTab: (n: number) => `المشاهدون · ${n}`,
  interestedTab: (n: number) => `المهتمون · ${n}`,
  noneInterested: 'لا يوجد مهتمون بعد',
};
