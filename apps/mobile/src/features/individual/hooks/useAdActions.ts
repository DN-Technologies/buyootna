import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import apiClient from '@/shared/api/api';
import { useDraftPublish } from '@/shared/hooks/properties/useDraftPublish';
import { ActivityItem } from '@/shared/hooks/properties/useMyActivity';
import { t } from '@/shared/i18n';
import { startNewAd } from '@/shared/navigation/newAdLauncher';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { shareProperty } from '@/shared/utils/helpers/property';
import {
  LISTING_UPDATED_MESSAGE,
  onListingUpdated,
} from '@/shared/utils/listingUpdated';

const MY_ACTIVITY_KEY = ['myActivity'];

type MyActivityCache = { activity: ActivityItem[] } | undefined;

interface UseAdActionsParams {
  refetch: () => unknown;
  triggerToast: (message: string, subtitle?: string | null) => unknown;
  freeAdsRemaining: number;
  // The ads currently listed on the tab (after the filter pill), which is
  // what "delete all" from the header menu removes
  listedAds?: ActivityItem[];
}

// State, sheet refs and handlers for the "اعلاناتي" tab: edit, feature,
// delete, and publishing drafts.
export function useAdActions({
  refetch,
  triggerToast,
  freeAdsRemaining,
  listedAds = [],
}: UseAdActionsParams) {
  const queryClient = useQueryClient();

  // Back from the edit screen after saving: say so here (the edit screen
  // returns to whichever screen opened it)
  useEffect(
    () => onListingUpdated(() => triggerToast(LISTING_UPDATED_MESSAGE)),
    [triggerToast],
  );

  const draftSheetRef = useRef<BottomSheetModal>(null);
  const [selectedDraft, setSelectedDraft] = useState<ActivityItem | undefined>(
    undefined,
  );

  // Active / hidden ad opened from its card. Looked up in the live list so a
  // visibility change shows up in the open sheet; the snapshot covers the
  // ad dropping out of the filtered list while the sheet is open
  const adSheetRef = useRef<BottomSheetModal>(null);
  const [selectedAdSnapshot, setSelectedAdSnapshot] = useState<
    ActivityItem | undefined
  >(undefined);
  const selectedAd = selectedAdSnapshot
    ? (listedAds.find((p) => p.id === selectedAdSnapshot.id) ??
      selectedAdSnapshot)
    : undefined;

  const deleteSheetRef = useRef<BottomSheetModal>(null);
  const [propertyToDelete, setPropertyToDelete] = useState<string | null>(
    null,
  );

  const deleteAllSheetRef = useRef<BottomSheetModal>(null);
  const toggleVisibilitySheetRef = useRef<BottomSheetModal>(null);
  const [isOptionsMenuVisible, setIsOptionsMenuVisible] = useState(false);

  const featureAdSheetRef = useRef<BottomSheetModal>(null);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
    null,
  );

  const allHidden =
    listedAds.length > 0 && listedAds.every((p) => Boolean(p.isHidden));

  const handleOpenAd = (property: ActivityItem) => {
    setSelectedAdSnapshot(property);
    adSheetRef.current?.present();
  };

  const handleShareSelectedAd = () => {
    if (!selectedAd) return;
    shareProperty({
      id: selectedAd.id,
      price: selectedAd.price ?? 0,
      location: selectedAd.location ?? '',
      category: selectedAd.category,
    });
  };

  const handleEditAd = (propertyId: string) => {
    // The dedicated edit screen: pre-filled, with the fields that can't
    // change after publishing locked. /add-listing is the create flow.
    router.push(`/edit-listing/${propertyId}`);
  };

  const handleFeatureAd = (propertyId: string) => {
    setSelectedPropertyId(propertyId);
    featureAdSheetRef.current?.present();
  };

  const handleDeleteAd = (propertyId: string) => {
    setPropertyToDelete(propertyId);
    deleteSheetRef.current?.present();
  };

  // Header "⋮" opens the ads options menu (delete all listed ads)
  const handleMenuPress = () => {
    setIsOptionsMenuVisible(true);
  };

  const handleCloseOptionsMenu = () => {
    setIsOptionsMenuVisible(false);
  };

  const handlePromptToggleVisibility = () => {
    setIsOptionsMenuVisible(false);
    if (listedAds.length === 0) return;
    toggleVisibilitySheetRef.current?.present();
  };

  const handlePromptDeleteAll = () => {
    setIsOptionsMenuVisible(false);
    if (listedAds.length === 0) return;
    deleteAllSheetRef.current?.present();
  };

  // Drops ads from every cached My Activity list right away so they vanish
  // as the sheet closes; returns the previous caches to restore on failure
  const removeFromCache = (ids: string[]) => {
    const snapshot = queryClient.getQueriesData<MyActivityCache>({
      queryKey: MY_ACTIVITY_KEY,
    });
    queryClient.setQueriesData<MyActivityCache>(
      { queryKey: MY_ACTIVITY_KEY },
      (old) =>
        old && {
          ...old,
          activity: old.activity.filter((p) => !ids.includes(p.id)),
        },
    );
    return () =>
      snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
  };

  // Optimistically updates isHidden on listed ads in query cache
  const updateHiddenInCache = (ids: string[], isHidden: boolean) => {
    const snapshot = queryClient.getQueriesData<MyActivityCache>({
      queryKey: MY_ACTIVITY_KEY,
    });
    queryClient.setQueriesData<MyActivityCache>(
      { queryKey: MY_ACTIVITY_KEY },
      (old) =>
        old && {
          ...old,
          activity: old.activity.map((p) =>
            ids.includes(p.id) ? { ...p, isHidden } : p,
          ),
        },
    );
    return () =>
      snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
  };

  const handleFeatureSuccess = () => {
    triggerToast(t('activity.ads.featuredTitle'), t('activity.ads.featuredBody'));
    refetch();
  };

  const handlePublishDraft = (property: ActivityItem) => {
    setSelectedDraft(property);
    draftSheetRef.current?.present();
  };

  const handleConfirmDelete = async (reason?: string) => {
    const propertyId = propertyToDelete;
    setPropertyToDelete(null);
    if (!propertyId) {
      // Never close the sheet as if something happened when nothing did
      showAlert(t('common.error'), t('activity.ads.deleteWhich'));
      return;
    }
    const restore = removeFromCache([propertyId]);
    try {
      await apiClient.delete(`/properties/${propertyId}`, {
        data: reason ? { reason } : undefined,
      });
      triggerToast(t('activity.ads.deleted'));
    } catch (err) {
      console.error('Error deleting property:', err);
      restore();
      showAlert(t('common.error'), getApiErrorMessage(err, t('activity.ads.deleteFailed')));
    } finally {
      refetch();
    }
  };

  const handleConfirmDeleteAll = async () => {
    const ids = listedAds.map((p) => p.id);
    if (ids.length === 0) return;
    const restore = removeFromCache(ids);
    const results = await Promise.allSettled(
      ids.map((id) => apiClient.delete(`/properties/${id}`)),
    );
    const failed = results.filter((r) => r.status === 'rejected').length;
    if (failed === 0) {
      triggerToast(t('activity.ads.deletedAll'));
    } else {
      // Put the list back; the refetch below removes the ones that did go
      restore();
      showAlert(
        t('common.error'),
        failed === ids.length
          ? t('activity.ads.deleteAllFailed')
          : t('activity.ads.deletePartial', { failed, total: ids.length }),
      );
    }
    refetch();
  };

  // The sheet's switch: show or hide just this ad
  const handleToggleAdVisibility = async (id: string, hide: boolean) => {
    const restore = updateHiddenInCache([id], hide);
    try {
      await apiClient.patch(`/properties/${id}`, { isHidden: hide });
      triggerToast(hide ? t('activity.ads.hiddenOne') : t('activity.ads.shownOne'));
    } catch (err) {
      restore();
      showAlert(t('common.error'), getApiErrorMessage(err, t('activity.ads.updateFailed')));
    } finally {
      refetch();
    }
  };

  const handleConfirmToggleVisibility = async () => {
    const ids = listedAds.map((p) => p.id);
    if (ids.length === 0) return;
    const targetIsHidden = !allHidden;
    const restore = updateHiddenInCache(ids, targetIsHidden);
    try {
      const results = await Promise.allSettled(
        ids.map((id) =>
          apiClient.patch(`/properties/${id}`, { isHidden: targetIsHidden }),
        ),
      );
      const failed = results.filter((r) => r.status === 'rejected').length;
      if (failed === 0) {
        triggerToast(
          targetIsHidden
            ? t('activity.ads.hiddenAll')
            : t('activity.ads.shownAll'),
        );
      } else {
        restore();
        showAlert(
          t('common.error'),
          failed === ids.length
            ? t('activity.ads.updateAllFailed')
            : t('activity.ads.updatePartial', { failed, total: ids.length }),
        );
      }
    } catch (err) {
      restore();
      showAlert(t('common.error'), getApiErrorMessage(err, t('activity.ads.updateAllFailed')));
    } finally {
      refetch();
    }
  };

  const handleCancelDelete = () => {
    setPropertyToDelete(null);
  };

  // «نشر» on a draft goes through the package step (see useDraftPublish)
  const draftPublish = useDraftPublish({
    onPublished: () => {
      triggerToast(t('activity.ads.published'));
      refetch();
    },
  });
  const handlePublishDraftAction = async (propertyId: string) => {
    const draft =
      selectedDraft?.id === propertyId
        ? selectedDraft
        : listedAds.find((ad) => ad.id === propertyId);
    await draftPublish.publish({
      id: propertyId,
      images: draft?.images,
      planSlotId: (draft as { planSlotId?: string | null } | undefined)
        ?.planSlotId,
      premium: draft?.isPremium,
    });
  };

  const handlePromoAction = () => {
    // A free ad left: a new ad (package step first); none: the packages
    if (freeAdsRemaining > 0) startNewAd();
    else router.push('/plans');
  };

  return {
    adSheetRef,
    selectedAd,
    handleOpenAd,
    handleShareSelectedAd,
    handleToggleAdVisibility,
    draftSheetRef,
    deleteSheetRef,
    deleteAllSheetRef,
    featureAdSheetRef,
    toggleVisibilitySheetRef,
    isOptionsMenuVisible,
    listedAdsCount: listedAds.length,
    allHidden,
    selectedDraft,
    selectedPropertyId,
    handleEditAd,
    handleFeatureAd,
    handleDeleteAd,
    handleMenuPress,
    handleCloseOptionsMenu,
    handlePromptDeleteAll,
    handleConfirmDeleteAll,
    handlePromptToggleVisibility,
    handleConfirmToggleVisibility,
    handleFeatureSuccess,
    handlePublishDraft,
    handleConfirmDelete,
    handleCancelDelete,
    handlePublishDraftAction,
    // The package sheets of «نشر» on a draft; render with the ad sheets
    draftPublishSheets: draftPublish.sheets,
    handlePromoAction,
  };
}
