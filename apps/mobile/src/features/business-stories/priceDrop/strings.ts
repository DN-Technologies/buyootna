import { formatNumber } from '@/shared/utils/formatNumber';

/** Business Stories B5 «تخفيض السعر» (Arabic only for now). */
export const PRICE_DROP_TEXT = {
  label: 'تخفيض السعر',
  offer: (oldPrice: number, newPrice: number) =>
    `خفّضت السعر من ${formatNumber(oldPrice)} إلى ${formatNumber(newPrice)} د.ك. هل تريد نشر قصة عن التخفيض؟`,
  create: 'إنشاء قصة',
  notNow: 'ليس الآن',
  chip: (percent: number) => `تخفيض السعر ${percent}%`,
  interested: (n: number) => `للمهتمين سابقاً فقط (${n})`,
};

/** Whole percent off, rounded down like the server's. */
export const percentOff = (oldPrice: number, price: number) =>
  Math.floor(((oldPrice - price) / oldPrice) * 100 + 1e-9);
