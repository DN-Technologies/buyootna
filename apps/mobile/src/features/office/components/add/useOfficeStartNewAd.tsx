import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { router } from 'expo-router';
import { useRef } from 'react';

import QuotaExhaustedSheet from '@/shared/components/add-listing/QuotaExhaustedSheet';
import { useStartNewAd } from '@/shared/hooks/properties/useStartNewAd';
import { presentSheet } from '@/shared/utils/presentSheet';

/**
 * An office's «اضافة اعلان» anywhere (the «+» sheet, عقاراتي, a governorate):
 * the package check first, as useStartNewAd. None left: «الباقات»; several:
 * «اختر الباقة»; then the form. QA: عقاراتي's and a governorate's buttons
 * opened the form straight away, with no ads left. Render `sheets`.
 */
export function useOfficeStartNewAd() {
  const quotaSheetRef = useRef<BottomSheetModal>(null);
  const newAd = useStartNewAd({
    openForm: () => router.push('/(office)/(listing)/office-add-listing'),
    onNoPackage: () => presentSheet(quotaSheetRef),
  });

  const sheets = (
    <>
      {newAd.sheets}
      <QuotaExhaustedSheet
        ref={quotaSheetRef}
        onBrowsePackages={() => router.push('/plans')}
      />
    </>
  );

  return { start: () => void newAd.start(), sheets, checking: newAd.checking };
}
