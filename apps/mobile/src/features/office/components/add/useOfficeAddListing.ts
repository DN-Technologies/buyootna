import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo } from 'react';

import { plansService, type PublishOption } from '@/shared/api/plans.service';
import { useContactPhonePrefill } from '@/shared/hooks/auth/useContactPhonePrefill';
import { useFreshListingForm } from '@/shared/hooks/properties/useFreshListingForm';
import { choosePackageForNewAd } from '@/shared/hooks/properties/useStartNewAd';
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

  // «عادي» / «مميز»: counted from the real publish options, the same the
  // package step offers (QA: «لديك 0» with ads left — the office's packages
  // aren't named normal / silver). Free ads publish as عادي
  const { data: publish, isLoading: isWalletLoading } = useQuery({
    queryKey: ['publishOptions'],
    queryFn: () => plansService.getPublishOptions(),
    staleTime: 0,
  });
  const options = useMemo(
    () => (publish?.options ?? []).filter((o) => o.adsRemaining > 0),
    [publish],
  );
  const ofLevel = (featured: boolean) =>
    options.filter((o) => o.featuredDays > 0 === featured);
  const sum = (list: PublishOption[]) =>
    list.reduce((total, o) => total + o.adsRemaining, 0);
  const normalQuota = sum(ofLevel(false));
  const featuredQuota = sum(ofLevel(true));
  const totalQuota = normalQuota + featuredQuota;

  const selectedPlan: OfficePlanType = adLevel === 'premium' ? 'featured' : 'normal';
  // A level is a package of that level: the form publishes from it
  const setSelectedPlan = (plan: OfficePlanType) => {
    const option = ofLevel(plan === 'featured')[0];
    if (option) choosePackageForNewAd(option);
  };

  // Only مميز left: start on it, not on an empty عادي
  useEffect(() => {
    if (!isWalletLoading && normalQuota === 0 && featuredQuota > 0 && selectedPlan === 'normal') {
      setSelectedPlan('featured');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWalletLoading, normalQuota, featuredQuota, selectedPlan]);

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
    featuredQuota,
    totalQuota,
    isWalletLoading,
    isFormValid,
    // The full preview checks the ad and publishes it
    handlePreviewAd: () => router.push('/(office)/(listing)/office-ad-preview'),
  };
}

export type OfficeAddListing = ReturnType<typeof useOfficeAddListing>;
