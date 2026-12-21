import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useCallback, useRef } from 'react';

import { reportsService } from '@/shared/api/reports.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

export function useChatReport(otherUserId?: string) {
  const reportSheetRef = useRef<BottomSheetModal>(null);

  const handleReportUser = useCallback(() => {
    reportSheetRef.current?.present();
  }, []);

  const handleSubmitReport = useCallback(
    async (reason: string, description?: string) => {
      if (!otherUserId) return;
      try {
        await reportsService.submitReport(otherUserId, reason, description);
        showAlert(
          t('sharedUi.sent'),
          t('sharedUi.report.sent'),
        );
      } catch (error: any) {
        const msg = error.response?.data?.message || t('stories.reportFailed');
        showAlert(t('common.error'), msg);
      }
    },
    [otherUserId],
  );

  return {
    reportSheetRef,
    handleReportUser,
    handleSubmitReport,
  };
}
