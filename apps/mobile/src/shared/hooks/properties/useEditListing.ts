import { BottomSheetModal } from '@gorhom/bottom-sheet';
import type { NavigationAction } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { offerPriceDropStory } from '@/features/business-stories/priceDrop/offerPriceDropStory';
import { propertiesService } from '@/shared/api/properties.service';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import {
  isListingFormValid,
  useListingStore,
} from '@/shared/store/useListingStore';
import { showAlert } from '@/shared/utils/alert';
import { getArabicCategoryLabel } from '@/shared/utils/helpers/property';
import { hasListingChanges } from '@/shared/utils/listingChanges';
import { notifyListingUpdated } from '@/shared/utils/listingUpdated';
import { refreshEditedAd } from '@/shared/utils/refreshEditedAd';

const isRemoteUrl = (uri: string) =>
  uri.startsWith('http://') || uri.startsWith('https://');

/**
 * The edit-ad screen's flow: load the ad into the listing form, guard
 * against leaving with unsaved changes, and save.
 */
export function useEditListing(id: string | undefined) {
  const router = useRouter();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const form = useListingStore();
  const { populateFromProperty, resetForm, buildApiPayload, images } = form;

  // Business Stories B5: companies and offices post stories
  const personaType = useAuthStore((s) => s.activeIdentity?.type);
  const storiesOn =
    useFeatureFlag('business-stories') &&
    (personaType === 'OFFICE' || personaType === 'COMPANY');

  const [saveLoading, setSaveLoading] = useState(false);
  const isSavedRef = useRef(false);
  const discardSheetRef = useRef<BottomSheetModal>(null);
  const [pendingNavigation, setPendingNavigation] =
    useState<NavigationAction | null>(null);

  // 1. Load the ad and fill the form with it
  const {
    data: initialProperty = null,
    isLoading,
    isError: loadError,
  } = useQuery({
    queryKey: ['editListingProperty', id],
    queryFn: () => propertiesService.getPropertyById(id!),
    enabled: !!id,
  });

  // Fill the form once per ad, and only while this screen is in front. The
  // tabs keep it mounted after it's left: a refresh of the ad in the
  // background refilled the shared form, and «إضافة إعلان» then opened on
  // the ad just edited (QA). Filled again only if the form was cleared since
  // (a new ad was started meanwhile).
  const loadedIdRef = useRef<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!initialProperty || !id) return;
      const formIsThisAd =
        loadedIdRef.current === id && useListingStore.getState().isEdit;
      if (formIsThisAd) return;
      populateFromProperty(initialProperty);
      loadedIdRef.current = id;
    }, [initialProperty, id, populateFromProperty]),
  );

  useEffect(() => {
    if (loadError) {
      console.error('Failed to load property for editing');
      showAlert(t('common.error'), t('sharedUi.listing.loadFailed'), [
        { text: t('common.ok'), onPress: () => router.back() },
      ]);
    }
  }, [loadError, router]);

  // The form is shared with the add-ad flow: leave it clean
  useEffect(() => resetForm, [resetForm]);

  const isDirty = !!initialProperty && hasListingChanges(form, initialProperty);
  // The latest value for the navigation listener, without re-subscribing
  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  // 2. Leaving with unsaved changes asks first
  useEffect(() => {
    return navigation.addListener('beforeRemove', (e) => {
      if (saveLoading || isSavedRef.current || !isDirtyRef.current) return;

      e.preventDefault();
      setPendingNavigation(e.data.action);
      discardSheetRef.current?.present();
    });
  }, [navigation, saveLoading]);

  const keepEditing = () => {
    discardSheetRef.current?.dismiss();
    setPendingNavigation(null);
  };

  const discardChanges = () => {
    discardSheetRef.current?.dismiss();
    if (pendingNavigation) navigation.dispatch(pendingNavigation);
  };

  // 3. Save: upload newly picked images, then update the ad
  const save = async () => {
    if (!id) return;
    try {
      setSaveLoading(true);

      const localUris = images.filter((uri) => !isRemoteUrl(uri));
      const uploadedUrls =
        localUris.length > 0
          ? await propertiesService.uploadImages(localUris)
          : [];
      const payload = buildApiPayload(false, [
        ...images.filter(isRemoteUrl),
        ...uploadedUrls,
      ]);

      await propertiesService.updateProperty(id, payload);
      // The ad's page and every list show the edit (QA: «اتصال» kept the
      // old number)
      refreshEditedAd(queryClient, id);

      isSavedRef.current = true;
      loadedIdRef.current = null;
      resetForm();
      // Back where the edit was opened (an individual's «نشاطي», an
      // office's ads), which says it's saved. It used to replace with
      // /activity, the individual's tab, for everyone (QA: an office got
      // the individual's tabs over its screens)
      notifyListingUpdated();
      if (router.canGoBack()) router.back();
      else router.replace('/');

      const oldPrice = initialProperty?.price;
      if (storiesOn && oldPrice && payload.price && payload.price < oldPrice) {
        void offerPriceDropStory({
          id,
          label: [getArabicCategoryLabel(payload.category), payload.location]
            .filter(Boolean)
            .join(' · '),
        });
      }
    } catch (error) {
      console.error('Failed to update property listing:', error);
      // The API's reason when it gives one (PRICE_REQUIRED, PRICE_NOT_CLEAR…),
      // not a bare «حدث خطأ» (QA: an office couldn't tell why a save failed)
      const reason = (error as { response?: { data?: { message?: unknown } } })
        ?.response?.data?.message;
      showAlert(
        t('common.error'),
        typeof reason === 'string' && reason
          ? reason
          : t('sharedUi.listing.editFailed'),
        [{ text: t('common.ok') }],
      );
    } finally {
      setSaveLoading(false);
    }
  };

  return {
    listingType: form.listingType,
    isLoading,
    saveLoading,
    canSave: isListingFormValid(form) && isDirty && !saveLoading,
    save,
    goBack: () => router.back(),
    discardSheetRef,
    keepEditing,
    discardChanges,
  };
}
