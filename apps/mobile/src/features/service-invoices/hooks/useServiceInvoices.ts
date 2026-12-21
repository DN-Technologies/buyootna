import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import {
  type ServiceInvoice,
  serviceInvoicesService,
} from '@/shared/api/serviceInvoices.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import {
  confirmPdfSaved,
  type SaveResult,
} from '@/shared/utils/savePdfToDevice';
import {
  exportServiceInvoicePdf,
  exportServiceInvoicesPdf,
  shareServiceInvoicePdf,
} from '@/shared/utils/serviceInvoicePdf';

import type { InvoicesMode,InvoiceSortOption } from '../types';

const SEARCH_DEBOUNCE_MS = 350;

/**
 * The فواتير الخدمات list: search (debounced) and sort go to the API; the
 * client can delete from their own list, the company can mark paid; both
 * export PDFs.
 */
export function useServiceInvoices(mode: InvoicesMode) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [sort, setSort] = useState<InvoiceSortOption>('all');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const queryKey = ['service-invoices', mode, debounced.trim(), sort];
  const query = useQuery({
    queryKey,
    queryFn: () => {
      const params = {
        search: debounced,
        sort: sort === 'all' ? undefined : sort,
      };
      return mode === 'client'
        ? serviceInvoicesService.list(params)
        : serviceInvoicesService.listIssued(params);
    },
  });
  const invoices = query.data ?? [];

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['service-invoices', mode] });

  const remove = async (invoice: ServiceInvoice) => {
    try {
      await serviceInvoicesService.remove(invoice.id);
      // Gone at once; the refetch confirms
      queryClient.setQueryData<ServiceInvoice[]>(queryKey, (list) =>
        (list ?? []).filter((inv) => inv.id !== invoice.id),
      );
      void refresh();
      return true;
    } catch (e) {
      showAlert(t('common.error'), getApiErrorMessage(e, t('serviceInvoices.deleteFailed')));
      return false;
    }
  };

  const markPaid = async (invoice: ServiceInvoice) => {
    try {
      const paid = await serviceInvoicesService.markPaid(invoice.id);
      queryClient.setQueryData<ServiceInvoice[]>(queryKey, (list) =>
        (list ?? []).map((inv) => (inv.id === paid.id ? paid : inv)),
      );
      return paid;
    } catch (e) {
      showAlert(t('common.error'), getApiErrorMessage(e, t('serviceInvoices.markPaidFailed')));
      return null;
    }
  };

  /**
   * «حذف» on the company side: asks, then cancels (kept, «ملغاة» for the
   * client); its list no longer shows it. `onCancelled` runs once it's done.
   */
  const [isCancelling, setIsCancelling] = useState(false);
  const cancel = (invoice: ServiceInvoice, onCancelled?: () => void) => {
    const run = async () => {
      setIsCancelling(true);
      try {
        await serviceInvoicesService.cancel(invoice.id);
        queryClient.setQueryData<ServiceInvoice[]>(queryKey, (list) =>
          (list ?? []).filter((inv) => inv.id !== invoice.id),
        );
        void refresh();
        void queryClient.invalidateQueries({ queryKey: ['company-clients'] });
        onCancelled?.();
      } catch (e) {
        showAlert(t('common.error'), getApiErrorMessage(e, t('serviceInvoices.deleteFailed')));
      } finally {
        setIsCancelling(false);
      }
    };
    showAlert(
      t('serviceInvoices.delete'),
      t('serviceInvoices.cancelBody', { no: invoice.invoiceNo }),
      [
        { text: t('bstories.scheduling.keep'), style: 'cancel' },
        { text: t('officeApp.delete'), style: 'destructive', onPress: () => void run() },
      ],
    );
  };

  const runExport = async (
    work: () => Promise<SaveResult>,
    // i18n-ok: which file, not shown
    what: 'الفاتورة' | 'كشف الفواتير',
  ) => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      if ((await work()) === 'saved') confirmPdfSaved(what);
    } catch {
      showAlert(t('common.error'), t('serviceInvoices.exportFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  const exportOne = (invoice: ServiceInvoice) =>
    // i18n-ok: which file, not shown
    runExport(() => exportServiceInvoicePdf(invoice), 'الفاتورة');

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

  const exportAll = () => {
    if (invoices.length === 0) {
      showAlert(t('common.notice'), t('more.invoices.nothingToExport'));
      return Promise.resolve();
    }
    // i18n-ok: which file, not shown
    return runExport(() => exportServiceInvoicesPdf(invoices), 'كشف الفواتير');
  };

  return {
    invoices,
    isLoading: query.isLoading,
    isError: query.isError,
    isRefetching: query.isRefetching,
    refetch: query.refetch,
    search,
    setSearch,
    // Searching with no results shows "no results", not the empty state
    isSearching: debounced.trim().length > 0,
    sort,
    setSort,
    isExporting,
    remove,
    markPaid,
    cancel,
    isCancelling,
    exportOne,
    shareOne,
    exportAll,
  };
}
