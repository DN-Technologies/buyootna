import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useListingStore } from '@/shared/store/useListingStore';

/**
 * «إضافة إعلان» shares its form with editing an ad: a new ad must never
 * start on an ad that was being edited. The edit screen stays mounted in
 * the tabs, so leaving it (back, or a tab) kept that ad in the form and the
 * next new ad opened on it until a restart (QA). A new ad in progress is
 * kept.
 */
export function useFreshListingForm() {
  useFocusEffect(
    useCallback(() => {
      const form = useListingStore.getState();
      if (form.isEdit) form.resetForm();
    }, []),
  );
}
