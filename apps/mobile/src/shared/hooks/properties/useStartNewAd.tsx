import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { plansService, type PublishOption } from '@/shared/api/plans.service';
import PlanSlotPickerSheet from '@/shared/components/add-listing/PlanSlotPickerSheet';
import { t } from '@/shared/i18n';
import { useListingStore } from '@/shared/store/useListingStore';
import { showAlert } from '@/shared/utils/alert';
import { presentSheet } from '@/shared/utils/presentSheet';

/** Puts the chosen package on the new ad's form. */
export function choosePackageForNewAd(option: PublishOption) {
  const form = useListingStore.getState();
  // Never on an ad that was being edited
  if (form.isEdit) form.resetForm();
  useListingStore.setState({
    planSlotId: option.slotId,
    planMaxImages: option.maxImagesPerAd,
    // The package decides it: one with featured days publishes مميز
    adLevel: option.featuredDays > 0 ? 'premium' : 'normal',
    adLevelChosen: true,
  });
}

/**
 * «اضافة اعلان»: which package first, then the form (QA: it was asked only
 * at «نشر», after the whole form). Several kinds of package: «اختر الباقة
 * لنشر الإعلان»; one: it's used; none: the packages sheet.
 */
export function useStartNewAd({
  openForm,
  onNoPackage,
  beforeAsking,
}: {
  openForm: () => void;
  onNoPackage: () => void;
  // Called before «اختر الباقة» opens (e.g. to close the «+» sheet)
  beforeAsking?: () => void;
}) {
  const queryClient = useQueryClient();
  const pickerRef = useRef<BottomSheetModal>(null);
  const [options, setOptions] = useState<PublishOption[]>([]);
  const [checking, setChecking] = useState(false);

  const pickAndOpen = (option: PublishOption) => {
    choosePackageForNewAd(option);
    openForm();
  };

  const start = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const res = await queryClient.fetchQuery({
        queryKey: ['publishOptions'],
        queryFn: () => plansService.getPublishOptions(),
        // The «+» sheet loads them ahead: no wait when that's recent. A
        // package used up meanwhile is caught at «نشر» (it asks again)
        staleTime: 30_000,
      });
      if (!res.canPublish || res.options.length === 0) {
        onNoPackage();
      } else if (res.options.length === 1) {
        pickAndOpen(res.options[0]);
      } else {
        setOptions(res.options);
        beforeAsking?.();
        presentSheet(pickerRef);
      }
    } catch {
      showAlert(
        t('feedback.connectionError'),
        t('sharedUi.listing.quotaCheckFailed'),
        [{ text: t('common.ok') }],
      );
    } finally {
      setChecking(false);
    }
  };

  const sheets = (
    <PlanSlotPickerSheet
      ref={pickerRef}
      options={options}
      onSelectSlot={(slotId) => {
        pickerRef.current?.dismiss();
        const option = options.find((o) => o.slotId === slotId);
        if (option) pickAndOpen(option);
      }}
    />
  );

  return { start, sheets, checking };
}
