import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { router } from 'expo-router';
import { useRef, useState } from 'react';

import apiClient from '@/shared/api/api';
import { plansService, type PublishOption } from '@/shared/api/plans.service';
import PlanSlotPickerSheet from '@/shared/components/add-listing/PlanSlotPickerSheet';
import QuotaExhaustedSheet from '@/shared/components/add-listing/QuotaExhaustedSheet';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { presentSheet } from '@/shared/utils/presentSheet';

export interface DraftToPublish {
  id: string;
  images?: string[];
  // The package it was saved with, when there is one
  planSlotId?: string | null;
  // Saved as «مميز»: only packages with featured ads
  premium?: boolean;
}

/**
 * «نشر» on a draft (نشاطي, the office's ads), with the same package step as
 * a new ad: the draft's own package if it has one, the only package there
 * is, or «اختر الباقة لنشر الإعلان» when there are several. Before, it sent
 * no package, so with more than one the server refused with «لديك أكثر من
 * باقة…» and there was no way to pick one (QA).
 */
export function useDraftPublish({ onPublished }: { onPublished: () => void }) {
  const slotPickerRef = useRef<BottomSheetModal>(null);
  const quotaSheetRef = useRef<BottomSheetModal>(null);
  const [options, setOptions] = useState<PublishOption[]>([]);
  const [noFeatured, setNoFeatured] = useState(false);
  const pendingId = useRef<string | null>(null);
  const busy = useRef(false);

  const publishWith = async (id: string, planSlotId?: string) => {
    try {
      await apiClient.patch(
        `/properties/${id}`,
        planSlotId ? { isDraft: false, planSlotId } : { isDraft: false },
      );
      onPublished();
    } catch (err) {
      showAlert('خطأ', getApiErrorMessage(err, 'فشل في نشر الإعلان'));
    }
  };

  const publish = async (draft: DraftToPublish) => {
    if (busy.current) return;
    busy.current = true;
    try {
      // Saved with a package: the server publishes from it
      if (draft.planSlotId) {
        await publishWith(draft.id);
        return;
      }
      const res = await plansService.getPublishOptions();
      const ofLevel = draft.premium
        ? res.options.filter((option) => option.featuredDays > 0)
        : res.options;
      if (!res.canPublish || ofLevel.length === 0) {
        setNoFeatured(res.canPublish && res.options.length > 0);
        presentSheet(quotaSheetRef);
        return;
      }
      // Only packages that take this many photos
      const photos = draft.images?.length ?? 0;
      const fitting = ofLevel.filter((option) => option.maxImagesPerAd >= photos);
      if (fitting.length === 0) {
        const most = Math.max(...ofLevel.map((o) => o.maxImagesPerAd));
        showAlert(
          'عدد الصور أكثر من المسموح',
          `باقاتك تسمح بـ ${most} صور كحد أقصى. عدّل الإعلان واحذف ${
            photos - most
          } من الصور ثم انشر.`,
        );
        return;
      }
      if (fitting.length === 1) {
        await publishWith(draft.id, fitting[0].slotId);
        return;
      }
      pendingId.current = draft.id;
      setOptions(fitting);
      presentSheet(slotPickerRef);
    } catch (err) {
      showAlert('خطأ', getApiErrorMessage(err, 'فشل في التحقق من رصيد الإعلانات'));
    } finally {
      busy.current = false;
    }
  };

  const onSelectSlot = async (slotId: string) => {
    slotPickerRef.current?.dismiss();
    const id = pendingId.current;
    pendingId.current = null;
    if (id) await publishWith(id, slotId);
  };

  const sheets = (
    <>
      <PlanSlotPickerSheet
        ref={slotPickerRef}
        options={options}
        onSelectSlot={(slotId) => void onSelectSlot(slotId)}
      />
      <QuotaExhaustedSheet
        ref={quotaSheetRef}
        onBrowsePackages={() => router.push('/plans')}
        title={noFeatured ? 'ليس لديك باقة تشمل إعلانات مميزة' : undefined}
        description={
          noFeatured
            ? 'هذه المسودة إعلان مميز. اشترِ باقة تشمل الإعلانات المميزة، أو عدّلها إلى إعلان عادي ثم انشر.'
            : undefined
        }
      />
    </>
  );

  return { publish, sheets };
}
