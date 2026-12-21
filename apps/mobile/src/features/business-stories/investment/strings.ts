import { formatNumber } from '@/shared/utils/formatNumber';

/** Business Stories B8 «فرصة استثمارية» (Arabic only for now, kept for translation). */
export const INVESTMENT_TEXT = {
  title: 'فرصة استثمارية',
  // Composer chip
  chipOff: 'فرصة استثمارية',
  chipOn: (yieldPct: number | null) =>
    yieldPct === null ? 'فرصة استثمارية' : `فرصة استثمارية · عائد ${yieldPct}%`,
  remove: 'إزالة الأرقام الاستثمارية',
  // The editor
  hint: 'السعر من إعلانك. اكتب الإيجار المتوقع ونحسب العائد.',
  price: 'السعر',
  noPrice: 'السعر غير معلن في الإعلان، فيظهر الإيجار فقط بدون عائد',
  rent: 'الإيجار المتوقع (د.ك)',
  rentPlaceholder: 'مثال: 1500',
  monthly: 'شهري',
  yearly: 'سنوي',
  fromListing: 'من «مدخول العقار» في إعلانك (شهري)، عدّله إن لزم',
  save: 'إضافة',
  clear: 'بدون أرقام',
  highYieldTitle: 'عائد مرتفع',
  highYield: (pct: number) =>
    `العائد ${pct}% أعلى بكثير من المعتاد. تأكد من السعر والإيجار قبل النشر.`,
  confirm: 'الأرقام صحيحة',
  review: 'مراجعة',
  // The figures, wherever they show
  annualRent: 'الإيجار السنوي المتوقع',
  yield: 'العائد السنوي',
  estimate: 'تقديري',
  disclaimer: 'الأرقام تقديرية وغير مضمونة',
  amount: (kwd: number) => `${formatNumber(kwd)} د.ك`,
  percent: (pct: number) => `${pct}%`,
  // C2 under an investment story
  requestInfo: 'اطلب معلومات',
  // Studio «مجدولة»
  withInvestment: 'فرصة استثمارية',
};
