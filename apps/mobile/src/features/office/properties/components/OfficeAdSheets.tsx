import { forwardRef } from 'react';

import AdPreviewSheet from '@/features/individual/components/activity/ads/AdPreviewSheet';
import FeatureAdSheet from '@/features/individual/components/activity/ads/FeatureAdSheet';
import DeleteConfirmationSheet from '@/features/individual/components/activity/delete-confirmation/DeleteConfirmationSheet';
import type { useAdActions } from '@/features/individual/hooks/useAdActions';

import { markDoneLabel } from '../officeProperties';
import OfficeConfirmSheet, {
  type OfficeConfirmSheetHandle,
} from './OfficeConfirmSheet';

export type OfficeAdSheetsHandle = OfficeConfirmSheetHandle;

/**
 * Every sheet the office's عقارات screens open: نشاطي's ad preview (with
 * «تم البيع»), draft publishing, delete, feature, and one confirmation sheet
 * whose texts follow what is being confirmed.
 */
const OfficeAdSheets = forwardRef<
  OfficeAdSheetsHandle,
  {
    adActions: ReturnType<typeof useAdActions>;
    onMarkDone: (propertyId: string) => void;
  }
>(({ adActions, onMarkDone }, ref) => {
  const selected = adActions.selectedAd;

  return (
    <>
      <AdPreviewSheet
        ref={adActions.draftSheetRef}
        property={adActions.selectedDraft}
        onDeletePress={() =>
          adActions.selectedDraft &&
          adActions.handleDeleteAd(adActions.selectedDraft.id)
        }
        onPublishPress={adActions.handlePublishDraftAction}
        onEditPress={() => {}}
      />
      {adActions.draftPublishSheets}
      <AdPreviewSheet
        ref={adActions.adSheetRef}
        variant="active"
        property={selected}
        onEditPress={() => {}}
        onFeaturePress={adActions.handleFeatureAd}
        onDeletePress={() => selected && adActions.handleDeleteAd(selected.id)}
        onSharePress={adActions.handleShareSelectedAd}
        onToggleVisibility={adActions.handleToggleAdVisibility}
        markDoneLabel={selected ? markDoneLabel(selected) : undefined}
        onMarkDonePress={onMarkDone}
      />
      <DeleteConfirmationSheet
        ref={adActions.deleteSheetRef}
        onConfirm={adActions.handleConfirmDelete}
        onCancel={adActions.handleCancelDelete}
      />
      <FeatureAdSheet
        ref={adActions.featureAdSheetRef}
        propertyId={adActions.selectedPropertyId || undefined}
      />
      <OfficeConfirmSheet ref={ref} />
    </>
  );
});

OfficeAdSheets.displayName = 'OfficeAdSheets';

export default OfficeAdSheets;
