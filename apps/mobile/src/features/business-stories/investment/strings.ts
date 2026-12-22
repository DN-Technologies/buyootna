import { t } from '@/shared/i18n';
import { formatNumber } from '@/shared/utils/formatNumber';

/** Business Stories B8 «فرصة استثمارية» (Arabic only for now, kept for translation). */
export const INVESTMENT_TEXT = {
  title: t('bstories.investment.title'),
  // Composer chip
  chipOff: t('bstories.investment.chipOff'),
  chipOn: (yieldPct: number | null) =>
    yieldPct === null
      ? t('bstories.investment.title')
      : t('bstories.investment.chipOn', { pct: yieldPct }),
  remove: t('bstories.investment.remove'),
  // The editor
  hint: t('bstories.investment.hint'),
  price: t('bstories.investment.price'),
  noPrice: t('bstories.investment.noPrice'),
  rent: t('bstories.investment.rent'),
  rentPlaceholder: t('bstories.investment.rentPlaceholder'),
  monthly: t('bstories.investment.monthly'),
  yearly: t('bstories.investment.yearly'),
  fromListing: t('bstories.investment.fromListing'),
  save: t('bstories.investment.save'),
  clear: t('bstories.investment.clear'),
  highYieldTitle: t('bstories.investment.highYieldTitle'),
  highYield: (pct: number) =>
    t('bstories.investment.highYield', { pct }),
  confirm: t('bstories.investment.confirm'),
  review: t('bstories.investment.review'),
  // The figures, wherever they show
  annualRent: t('bstories.investment.annualRent'),
  yield: t('bstories.investment.yield'),
  estimate: t('bstories.investment.estimate'),
  disclaimer: t('bstories.investment.disclaimer'),
  amount: (kwd: number) => t('common.amountKwd', { amount: formatNumber(kwd) }),
  percent: (pct: number) => `${pct}%`,
  // C2 under an investment story
  requestInfo: t('bstories.investment.requestInfo'),
  // Studio «مجدولة»
  withInvestment: t('bstories.investment.withInvestment'),
};
