import { t } from '@/shared/i18n';
import { formatNumber } from '@/shared/utils/formatNumber';

/** Business Stories B5 «تخفيض السعر» (Arabic only for now). */
export const PRICE_DROP_TEXT = {
  label: t('bstories.priceDrop.label'),
  offer: (oldPrice: number, newPrice: number) =>
    t('bstories.priceDrop.offer', {
      oldPrice: formatNumber(oldPrice),
      newPrice: formatNumber(newPrice),
    }),
  create: t('bstories.priceDrop.create'),
  notNow: t('bstories.priceDrop.notNow'),
  chip: (percent: number) => t('bstories.priceDrop.chip', { percent }),
  interested: (n: number) => t('bstories.priceDrop.interested', { n }),
};

/** Whole percent off, rounded down like the server's. */
export const percentOff = (oldPrice: number, price: number) =>
  Math.floor(((oldPrice - price) / oldPrice) * 100 + 1e-9);
