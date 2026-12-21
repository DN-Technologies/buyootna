import { type RefObject, useRef } from 'react';

import CloseListingSheet, {
  type CloseListingHandle,
} from '@/features/business-stories/closing/CloseListingSheet';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import type { ActivityItem } from '@/shared/hooks/properties/useMyActivity';
import { t } from '@/shared/i18n';
import { getArabicCategoryLabel } from '@/shared/utils/helpers/property';

import type { OfficeAdSheetsHandle } from './components/OfficeAdSheets';
import { markDoneLabel } from './officeProperties';
import type { useOfficeBulkActions } from './useOfficeProperties';

/**
 * «تم البيع» on عقارات المكتب and a governorate: the confirmation, then the
 * ad moves to المؤرشفة. With `business-stories` on (B6) it asks how the ad
 * closed and what about its stories instead. Render `sheet`.
 */
export function useCloseAd({
  ads,
  sheets,
  bulk,
  notify,
}: {
  ads: ActivityItem[];
  sheets: RefObject<OfficeAdSheetsHandle | null>;
  bulk: ReturnType<typeof useOfficeBulkActions>;
  notify: (message: string) => void;
}) {
  const storiesOn = useFeatureFlag('business-stories');
  const closing = useRef<CloseListingHandle>(null);

  const closeAd = (propertyId: string) => {
    const ad = ads.find((a) => a.id === propertyId);
    if (!ad) return;
    const label = markDoneLabel(ad);
    if (storiesOn) {
      closing.current?.start({
        id: ad.id,
        dealLabel: label,
        storyLabel: [getArabicCategoryLabel(ad.category), ad.location].filter(Boolean).join(' · '),
      });
      return;
    }
    sheets.current?.confirm({ kind: 'markDone', label }, async () => {
      if (await bulk.markDone(propertyId)) notify(t('officeApp.ads.movedToArchive'));
    });
  };

  const sheet = storiesOn ? (
    <CloseListingSheet
      ref={closing}
      onChanged={(message) => {
        void bulk.refresh();
        notify(message);
      }}
    />
  ) : null;

  return { closeAd, sheet };
}
