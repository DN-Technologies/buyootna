import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useCallback, useRef } from 'react';

import { reportsService } from '@/shared/api/reports.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

export function useCompanyReport(targetUserId?: string) {
  const reportSheetRef = useRef<BottomSheetModal>(null);

  const handleOpenReport = useCallback(() => {
    reportSheetRef.current?.present();
  }, []);

  const handleSubmitReport = useCallback(
    async (reason: string, description?: string) => {
      if (!targetUserId) return;
      try {
        await reportsService.submitReport(targetUserId, reason, description);
        showAlert(
          t('sharedUi.sent'),
          t('sharedUi.report.sent'),
        );
      } catch (error: any) {
        const msg = error.response?.data?.message || t('stories.reportFailed');
        showAlert(t('common.error'), msg);
      }
    },
    [targetUserId],
  );

  return {
    reportSheetRef,
    handleOpenReport,
    handleSubmitReport,
  };
}
