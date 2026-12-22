import apiClient from '@/shared/api/api';
import { t } from '@/shared/i18n';

export interface PlanPackage {
  id: string;
  // Regular ads
  adsCount: number;
  price: number;
  // An office package's featured ads («1 اعلان مميز», «3 اعلانات مميزة»)
  featuredAdsCount?: number;
  // «صلاحية انتهاء الباقة»: unused ads are lost after this many months
  validityMonths?: number | null;
}

export interface PlanItem {
  id: string;
  slug: string;
  name: string;
  price: number;
  originalPrice: number | null;
  discountText: string | null;
  badge: string | null;
  features: string[];
  color: string;
  packages?: PlanPackage[];
}

export interface WalletSlot {
  id: string;
  planId: string;
  planName: string;
  planSlug: string;
  color?: string;
  badge?: string;
  adsRemaining: number;
  maxActiveAds: number;
  // Ads the slot started with; absent from APIs that predate plan packages
  totalAds?: number;
  // An office credit's «اعلان مميز», and when its unused ads are lost
  featured?: boolean;
  expiresAt?: string | null;
  createdAt: string;
}

export interface PackageHistoryItem {
  id: string;
  displayId: string;
  planName: string;
  planSlug: string;
  status: 'ACTIVE' | 'EXPIRED';
  dateText: string;
  createdAt: string;
  // When the bundle ends; older APIs leave it out (then dateText is shown)
  expiresAt?: string;
}

export interface WalletHistoryItem extends PackageHistoryItem {
  adsRemaining: number;
}

export interface WalletBalanceCounts {
  gold: number;
  silver: number;
  regular: number;
}

export interface UserWallet {
  freeAdsRemaining: number;
  slots: WalletSlot[];
  balanceCounts?: WalletBalanceCounts;
  history?: WalletHistoryItem[];
}

export interface PublishOption {
  type: 'FREE_QUOTA' | 'PLAN_SLOT';
  slotId: string;
  title: string;
  subtitle: string;
  planName: string;
  color: string;
  adsRemaining: number;
  durationDays: number;
  maxImagesPerAd: number;
  featuredDays: number;
  prioritySearch: boolean;
}

export interface PublishOptionsResponse {
  canPublish: boolean;
  options: PublishOption[];
}

/** The code advertised at the top of «الباقات» (admin: إظهار في صفحة الباقات). */
export interface PlansPromo {
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
}

/**
 * One row per kind of package: buying the same package several times gave
 * a slot each, so «اختر الباقة» listed «باقة الذهبية · متبقي 1» five times
 * and asked to pick between identical ones (owner). Slots of the same plan,
 * benefits and expiry merge into one, with their ads added up; it publishes
 * from the first of them (the server uses up one slot at a time).
 */
export function groupPublishOptions(options: PublishOption[]): PublishOption[] {
  const groups = new Map<string, PublishOption>();
  for (const option of options) {
    if (option.type !== 'PLAN_SLOT') {
      groups.set(`${option.type}:${option.slotId}`, option);
      continue;
    }
    // «· صالحة حتى …»: slots that end on different days stay apart
    const until = option.subtitle.split(' · ').slice(1).join(' · ');
    const key = [
      option.title,
      option.planName,
      option.durationDays,
      option.maxImagesPerAd,
      option.featuredDays,
      option.prioritySearch,
      until,
    ].join('|');
    const seen = groups.get(key);
    if (!seen) {
      groups.set(key, option);
      continue;
    }
    const adsRemaining = seen.adsRemaining + option.adsRemaining;
    groups.set(key, {
      ...seen,
      adsRemaining,
      subtitle: `${t('plans.wallet.leftInPlan', { n: adsRemaining })}${until ? ` · ${until}` : ''}`,
    });
  }
  return [...groups.values()];
}

export const plansService = {
  // null when none is advertised, or from an API that predates it
  getPromo: async (
    purpose: 'PLAN' | 'SUBSCRIPTION' = 'PLAN',
  ): Promise<PlansPromo | null> => {
    try {
      const response = await apiClient.get<PlansPromo | null>('/plans/promo', {
        params: { purpose },
      });
      return response.data?.code ? response.data : null;
    } catch {
      return null;
    }
  },

  // An office gets its own plans (Figma 10180:31480); everyone else, the
  // individuals'
  getPlans: async (audience?: 'OFFICE'): Promise<PlanItem[]> => {
    const response = await apiClient.get<PlanItem[]>('/plans', {
      params: audience ? { audience } : undefined,
    });
    return response.data;
  },

  getWallet: async (): Promise<UserWallet> => {
    const response = await apiClient.get<UserWallet>('/plans/wallet');
    return response.data;
  },

  getPublishOptions: async (): Promise<PublishOptionsResponse> => {
    const response = await apiClient.get<PublishOptionsResponse>(
      '/plans/wallet/publish-options',
    );
    return {
      ...response.data,
      options: groupPublishOptions(response.data.options ?? []),
    };
  },
};
