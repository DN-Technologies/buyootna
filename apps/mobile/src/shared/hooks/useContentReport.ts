import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useCallback, useRef, useState } from 'react';

import { reportsService } from '@/shared/api/reports.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

export type ReportableContent = { kind: 'property' | 'review'; id: string };

/**
 * Reporting a listing or a review (App Store Guideline 1.2): opens the
 * reason sheet for one item, then files the report. Same messages as the
 * account reports (useCompanyReport).
 */
export function useContentReport() {
  const reportSheetRef = useRef<BottomSheetModal>(null);
  const [target, setTarget] = useState<ReportableContent | null>(null);

  const openReport = useCallback((content: ReportableContent) => {
    setTarget(content);
    reportSheetRef.current?.present();
  }, []);

  const submitReport = useCallback(
    async (reason: string, description?: string) => {
      if (!target) return;
      try {
        if (target.kind === 'property') {
          await reportsService.reportProperty(target.id, reason, description);
        } else {
          await reportsService.reportReview(target.id, reason, description);
        }
        showAlert(
          t('sharedUi.sent'),
          t('sharedUi.report.sent24h'),
        );
      } catch (error: any) {
        const msg = error?.response?.data?.message || t('stories.reportFailed');
        showAlert(t('common.error'), msg);
      }
    },
    [target],
  );

  return { reportSheetRef, openReport, submitReport };
}
