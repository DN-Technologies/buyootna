import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  type ServiceInvoice,
  serviceInvoicesService,
} from '@/shared/api/serviceInvoices.service';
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
        confirmPdfSaved('الفاتورة');
    } catch {
      showAlert('خطأ', 'حدث خطأ أثناء تصدير الفاتورة. يرجى المحاولة لاحقاً');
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
      showAlert('خطأ', 'تعذر مشاركة الفاتورة. يرجى المحاولة لاحقاً');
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
      showAlert('خطأ', getApiErrorMessage(e, 'تعذر تأكيد الدفع'));
      return null;
    } finally {
      setIsMarkingPaid(false);
    }
  };

  const cancel = (invoice: ServiceInvoice, onCancelled?: (inv: ServiceInvoice) => void) =>
    showAlert(
      'حذف الفاتورة',
      `سيتم إلغاء الفاتورة ${invoice.invoiceNo} وإشعار العميل بذلك، ولا يمكن التراجع عن ذلك.`,
      [
        { text: 'تراجع', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setIsCancelling(true);
              try {
                const cancelled = await serviceInvoicesService.cancel(invoice.id);
                refresh();
                onCancelled?.(cancelled);
              } catch (e) {
                showAlert('خطأ', getApiErrorMessage(e, 'تعذر حذف الفاتورة'));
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
