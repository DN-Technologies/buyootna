import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo } from 'react';

import { groupWalletSlots } from '@/features/individual/utils/planWallet';
import { plansService } from '@/shared/api/plans.service';
import { useContactPhonePrefill } from '@/shared/hooks/auth/useContactPhonePrefill';
import { useFreshListingForm } from '@/shared/hooks/properties/useFreshListingForm';
import {
  isListingFormValid,
  useListingStore,
} from '@/shared/store/useListingStore';

import type { OfficePlanType } from './OfficePlanQuotaSelector';

/**
 * The office's إضافة إعلان (Figma 4494:141944, 4494:141833, 4494:142107).
 * Every field lives in the shared listing store and is drawn with the same
 * pieces as a person's ad (owner: «exactly like the Figma»), so the office
 * screen keeps no copy of its own: no made-up values, the real map, the
 * real area list. What's the office's own: its phone is always shown, a
 * sale or rent ad always states its price, and the plan cards.
 */
export function useOfficeAddListing() {
  const router = useRouter();
  const store = useListingStore();
  const { listingType, phoneNumber, adLevel, updateField, fetchFeatures } =
    store;
  const resetCategoryDetails = useListingStore((s) => s.resetCategoryDetails);

  // Never on an ad that was being edited (QA), nor another form's leftovers
  useFreshListingForm();
  useEffect(() => {
    resetCategoryDetails();
    fetchFeatures();
  }, [resetCategoryDetails, fetchFeatures]);

  // An office is reached by phone: the number is always on the ad
  useEffect(() => {
    updateField('showPhone', true);
  }, [updateField]);
  const setPhone = useCallback(
    (phone: string) => updateField('phoneNumber', phone),
    [updateField],
  );
  useContactPhonePrefill(phoneNumber, setPhone);

  // An office's sale or rent ad must state its price (Ministry of Commerce,
  // December 2024): no switch to hide it there
  const priceRequired = listingType !== 'exchange';
  useEffect(() => {
    if (priceRequired) updateField('showPrice', true);
  }, [priceRequired, updateField]);

  // The office's real wallet (QA: never hardcoded counts)
  const { data: wallet, isLoading: isWalletLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => plansService.getWallet(),
    staleTime: 0,
  });
  const walletTiers = useMemo(
    () => groupWalletSlots(wallet?.slots ?? []),
    [wallet],
  );
  const normalQuota =
    walletTiers.find((tier) => tier.planSlug === 'normal')?.adsRemaining ?? 0;
  const silverQuota =
    walletTiers.find((tier) => tier.planSlug === 'silver')?.adsRemaining ?? 0;
  const totalQuota = normalQuota + silverQuota;

  // «اختر نوع اعلانك»: فضي is the featured level
  const selectedPlan: OfficePlanType = adLevel === 'premium' ? 'silver' : 'normal';
  const setSelectedPlan = (plan: OfficePlanType) => {
    updateField('adLevel', plan === 'silver' ? 'premium' : 'normal');
    updateField('adLevelChosen', true);
  };

  const isFormValid =
    isListingFormValid(store) &&
    // Publishing takes an ad credit; unknown (still loading) doesn't block
    (isWalletLoading || totalQuota > 0);

  return {
    goBack: () => router.back(),
    priceRequired,
    selectedPlan,
    setSelectedPlan,
    normalQuota,
    silverQuota,
    totalQuota,
    isWalletLoading,
    isFormValid,
    // The full preview checks the ad and publishes it
    handlePreviewAd: () => router.push('/(office)/(listing)/office-ad-preview'),
  };
}

export type OfficeAddListing = ReturnType<typeof useOfficeAddListing>;
