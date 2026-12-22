import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  type ServiceInvoice,
  serviceInvoicesService,
} from '@/shared/api/serviceInvoices.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { confirmPdfSaved } from '@/shared/utils/savePdfToDevice';
import {
  exportServiceInvoicePdf,
  shareServiceInvoicePdf,
} from '@/shared/utils/serviceInvoicePdf';

/**
 * تحميل / مشاركة / حذف / تحديد كمدفوعة on one invoice, outside the
 * فواتير الخدمات list (a client's page, a request). Each refreshes the
 * client views and that list.
 */
export function useInvoiceActions() {
  const queryClient = useQueryClient();
  const [isExporting, setIsExporting] = useState(false);
  const [isMarkingPaid, setIsMarkingPaid] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['company-clients'] });
    void queryClient.invalidateQueries({ queryKey: ['service-invoices'] });
  };

  const exportOne = async (invoice: ServiceInvoice) => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      if ((await exportServiceInvoicePdf(invoice)) === 'saved')
        // i18n-ok: which file, not shown
        confirmPdfSaved('الفاتورة');
    } catch {
      showAlert(t('common.error'), t('serviceInvoices.exportFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  const shareOne = async (invoice: ServiceInvoice) => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await shareServiceInvoicePdf(invoice);
    } catch {
      showAlert(t('common.error'), t('companyApp.invoice.shareFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  const markPaid = async (invoice: ServiceInvoice) => {
    setIsMarkingPaid(true);
    try {
      const paid = await serviceInvoicesService.markPaid(invoice.id);
      refresh();
      return paid;
    } catch (e) {
      showAlert(t('common.error'), getApiErrorMessage(e, t('serviceInvoices.markPaidFailed')));
      return null;
    } finally {
      setIsMarkingPaid(false);
    }
  };

  const cancel = (invoice: ServiceInvoice, onCancelled?: (inv: ServiceInvoice) => void) =>
    showAlert(
      t('serviceInvoices.delete'),
      t('serviceInvoices.cancelBody', { no: invoice.invoiceNo }),
      [
        { text: t('bstories.scheduling.keep'), style: 'cancel' },
        {
          text: t('officeApp.delete'),
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setIsCancelling(true);
              try {
                const cancelled = await serviceInvoicesService.cancel(invoice.id);
                refresh();
                onCancelled?.(cancelled);
              } catch (e) {
                showAlert(t('common.error'), getApiErrorMessage(e, t('serviceInvoices.deleteFailed')));
              } finally {
                setIsCancelling(false);
              }
            })();
          },
        },
      ],
    );

  return {
    isExporting,
    isMarkingPaid,
    isCancelling,
    exportOne,
    shareOne,
    markPaid,
    cancel,
  };
}
