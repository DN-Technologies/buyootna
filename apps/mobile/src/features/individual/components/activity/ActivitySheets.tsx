import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { router } from 'expo-router';
import { RefObject } from 'react';

import { TrashLargeIcon } from '@/assets/icons/activity';
import AdPreviewSheet from '@/features/individual/components/activity/ads/AdPreviewSheet';
import FeatureAdSheet from '@/features/individual/components/activity/ads/FeatureAdSheet';
import ToggleAdsVisibilitySheet from '@/features/individual/components/activity/ads/ToggleAdsVisibilitySheet';
import AlertDetailsSheet from '@/features/individual/components/activity/alerts/AlertDetailsSheet';
import DeleteAllAlertsSheet from '@/features/individual/components/activity/alerts/DeleteAllAlertsSheet';
import {
  AD_DEAL_OPTIONS,
  AD_SORT_OPTIONS,
  type AdDealFilter,
  type AdSortBy,
} from '@/features/individual/components/activity/constants';
import DeleteConfirmationSheet from '@/features/individual/components/activity/delete-confirmation/DeleteConfirmationSheet';
import ConfirmActionSheet from '@/features/individual/components/activity/offers/ConfirmActionSheet';
import {
  OffersFilterSheet,
  OffersSortSheet,
} from '@/features/individual/components/activity/offers/OffersPickerSheets';
import type { useAdActions } from '@/features/individual/hooks/useAdActions';
import type { useAlertActions } from '@/features/individual/hooks/useAlertActions';
import type { useRequestActions } from '@/features/individual/hooks/useRequestActions';
import RadioSelectionSheet from '@/shared/components/profile/RadioSelectionSheet';
import { t } from '@/shared/i18n';

export interface ActivitySheetsProps {
  adActions: ReturnType<typeof useAdActions>;
  alertActions: ReturnType<typeof useAlertActions>;
  requestActions: ReturnType<typeof useRequestActions>;
  sortSheetRef: RefObject<BottomSheetModal | null>;
  sortBy: AdSortBy;
  onSortChange: (sortBy: AdSortBy) => void;
  filterSheetRef: RefObject<BottomSheetModal | null>;
  dealFilter: AdDealFilter;
  onDealFilterChange: (deal: AdDealFilter) => void;
}

// All bottom sheets of the activity screen
export default function ActivitySheets({
  adActions,
  alertActions,
  requestActions,
  sortSheetRef,
  sortBy,
  onSortChange,
  filterSheetRef,
  dealFilter,
  onDealFilterChange,
}: ActivitySheetsProps) {
  const { selectedDraft } = adActions;

  return (
    <>
      {/* --- Property Preview Bottom Sheet --- */}
      <AdPreviewSheet
        ref={adActions.draftSheetRef}
        property={selectedDraft}
        onDeletePress={() =>
          selectedDraft && adActions.handleDeleteAd(selectedDraft.id)
        }
        onPublishPress={adActions.handlePublishDraftAction}
        onEditPress={() => {}}
      />
      {adActions.draftPublishSheets}

      {/* --- Active / hidden ad: details, edit, feature, delete --- */}
      <AdPreviewSheet
        ref={adActions.adSheetRef}
        variant="active"
        property={adActions.selectedAd}
        onEditPress={() => {}}
        onFeaturePress={adActions.handleFeatureAd}
        onDeletePress={() =>
          adActions.selectedAd &&
          adActions.handleDeleteAd(adActions.selectedAd.id)
        }
        onSharePress={adActions.handleShareSelectedAd}
        onToggleVisibility={adActions.handleToggleAdVisibility}
      />

      {/* --- Delete Confirmation Bottom Sheet --- */}
      <DeleteConfirmationSheet
        ref={adActions.deleteSheetRef}
        onConfirm={adActions.handleConfirmDelete}
        onCancel={adActions.handleCancelDelete}
      />

      {/* --- Delete All Ads Confirmation (header "⋮" menu) --- */}
      <DeleteConfirmationSheet
        ref={adActions.deleteAllSheetRef}
        onConfirm={adActions.handleConfirmDeleteAll}
        title={t('activity.ads.deleteAllTitle')}
        description={t('activity.ads.deleteAllBody', { count: adActions.listedAdsCount })}
        confirmLabel={t('activity.ads.deleteAll')}
        skipReasonStep
      />

      {/* --- Toggle Ads Visibility Bottom Sheet --- */}
      <ToggleAdsVisibilitySheet
        ref={adActions.toggleVisibilitySheetRef}
        mode={adActions.allHidden ? 'show' : 'hide'}
        onConfirm={adActions.handleConfirmToggleVisibility}
      />

      {/* --- Alert Delete Confirmation Bottom Sheet --- */}
      <DeleteConfirmationSheet
        ref={alertActions.alertDeleteSheetRef}
        onConfirm={alertActions.handleConfirmDeleteAlert}
        onCancel={alertActions.handleCancelDeleteAlert}
        title={t('activity.alerts.deleteTitle')}
        description={t('activity.alerts.deleteBody')}
        confirmLabel={t('activity.alerts.delete')}
        skipReasonStep
      />

      {/* --- Delete All Alerts Confirmation Bottom Sheet --- */}
      <DeleteAllAlertsSheet
        ref={alertActions.deleteAllAlertsSheetRef}
        onConfirm={alertActions.handleConfirmDeleteAllAlerts}
        onCancel={alertActions.handleCancelDeleteAllAlerts}
      />

      {/* --- Alert Details Bottom Sheet (Auctions & Properties) --- */}
      <AlertDetailsSheet
        ref={alertActions.alertDetailsSheetRef}
        alert={alertActions.selectedAlertForDetails}
        isActive={
          alertActions.selectedAlertForDetails
            ? alertActions.isAlertActive(alertActions.selectedAlertForDetails.id)
            : true
        }
        onToggleActive={alertActions.handleToggleAlertActive}
        onClose={alertActions.handleCloseAlertDetails}
        onDeletePress={alertActions.handleDeleteFromDetails}
        onEditPress={(alert) => {
          alertActions.handleCloseAlertDetails();
          router.push({ pathname: '/add-alert', params: { editId: alert.id } });
        }}
        onViewMatchesPress={(alert) => {
          alertActions.handleCloseAlertDetails();
          router.push(`/alert-matches/${alert.id}` as any);
        }}
      />

      {/* --- عروضي: sort, service filter and delete-all --- */}
      <OffersSortSheet
        ref={requestActions.sortSheetRef}
        value={requestActions.sort}
        onChange={requestActions.setSort}
      />
      <OffersFilterSheet
        ref={requestActions.filterSheetRef}
        categories={requestActions.categories}
        selected={requestActions.selectedCategories}
        onChange={requestActions.setSelectedCategories}
      />
      <ConfirmActionSheet
        ref={requestActions.deleteAllSheetRef}
        variant="danger"
        icon={<TrashLargeIcon />}
        iconBackground="#FFEBEB"
        title={t('activity.requests.deleteAllTitle')}
        description={t('activity.requests.deleteAllBody')}
        confirmLabel={t('activity.requests.deleteAllConfirm')}
        onConfirm={requestActions.handleConfirmDeleteAll}
      />

      {/* --- Feature Ad Bottom Sheet --- */}
      <FeatureAdSheet
        ref={adActions.featureAdSheetRef}
        propertyId={adActions.selectedPropertyId || undefined}
      />

      {/* --- Sort Ads Bottom Sheet --- */}
      <RadioSelectionSheet
        ref={sortSheetRef}
        title={t('common.sortBy')}
        options={AD_SORT_OPTIONS}
        selectedValue={sortBy}
        onSelect={(value) => onSortChange(value as AdSortBy)}
        snapPoints={['40%']}
      />

      {/* --- Filter Ads Bottom Sheet (تصفية البحث): the deal type, per the
          Figma sheet; the status chips stay on the screen --- */}
      <RadioSelectionSheet
        ref={filterSheetRef}
        title={t('activity.filterTitle')}
        options={AD_DEAL_OPTIONS}
        selectedValue={dealFilter}
        onSelect={(value) => onDealFilterChange(value as AdDealFilter)}
        snapPoints={['50%']}
      />
    </>
  );
}
