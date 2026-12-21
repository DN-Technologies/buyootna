import { t } from '@/shared/i18n';
export type PlanTierId = 'basic' | 'gold';

export interface PlanOption {
  id: string;
  slug: string;
  adsCount: number;
  label: string;
  price: string;
  // An office package, bought by id; «1 اعلان مميز» is drawn in orange
  packageId?: string;
  featured?: boolean;
}

export interface PlanTier {
  id: PlanTierId;
  title: string;
  features: string[];
  options: PlanOption[];
  recommended: boolean;
}

export const BASIC_TIER: PlanTier = {
  id: 'basic',
  title: t('plans.basicTitle'),
  recommended: false,
  features: [
    t('plans.feature.days30'),
    t('plans.feature.photos5'),
    t('plans.feature.inSearch'),
    t('plans.feature.directContact'),
  ],
  options: [
    {
      id: 'basic-1',
      slug: 'regular',
      adsCount: 1,
      label: t('plans.packageLabel', { count: 1 }),
      price: t('common.amountKwd', { amount: 2 }),
    },
    {
      id: 'basic-3',
      slug: 'regular',
      adsCount: 3,
      label: t('plans.packageLabel', { count: 3 }),
      price: t('common.amountKwd', { amount: 6 }),
    },
  ],
};

export const GOLD_TIER: PlanTier = {
  id: 'gold',
  title: t('plans.goldTitle'),
  recommended: true,
  features: [
    t('plans.feature.featured'),
    t('plans.feature.photos15'),
    t('plans.feature.days30'),
    t('plans.feature.topOfSearch'),
    t('plans.feature.mapPriority'),
  ],
  options: [
    {
      id: 'gold-1',
      slug: 'gold',
      adsCount: 1,
      label: t('plans.packageLabel', { count: 1 }),
      price: t('common.amountKwd', { amount: 3 }),
    },
    {
      id: 'gold-3',
      slug: 'gold',
      adsCount: 3,
      label: t('plans.packageLabel', { count: 3 }),
      price: t('common.amountKwd', { amount: 9 }),
    },
  ],
};

export const PLAN_TIERS: PlanTier[] = [BASIC_TIER, GOLD_TIER];
