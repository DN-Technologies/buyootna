import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InvoicesEmptyIcon } from '@/assets/icons/more';
import {
  type InvoiceResponse,
  invoicesService,
  InvoiceStatus,
} from '@/shared/api/invoices.service';
import ConnectionErrorModal from '@/shared/components/feedback/ConnectionErrorModal';
import ListRowSkeleton from '@/shared/components/skeletons/ListRowSkeleton';
import { t } from '@/shared/i18n';
import { getIdentityPlansRoute } from '@/shared/navigation/getIdentityHomeRoute';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { exportInvoicesToPdf } from '@/shared/utils/invoiceExportHelper';
import { BACK_CHEVRON } from '@/shared/utils/rtlText';
import { confirmPdfSaved } from '@/shared/utils/savePdfToDevice';

const TABS = [
  { key: 'ALL', label: t('common.all') },
  { key: 'PAID', label: t('more.invoices.paid') },
  { key: 'OVERDUE', label: t('more.invoices.expired') },
  { key: 'CANCELLED', label: t('more.invoices.cancelled') },
];

export default function InvoicesScreen() {
  const router = useRouter();
  // Companies open this screen too (الفواتير in their More)
  const identityType = useAuthStore((state) => state.activeIdentity?.type);
  const [activeTab, setActiveTab] = useState<'ALL' | InvoiceStatus>('ALL');
  const [isExporting, setIsExporting] = useState(false);

  const {
    data: invoices = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => invoicesService.getInvoices(),
  });

  // Let the user dismiss the error modal without forcing a retry — the
  // query itself stays in an error state until the next successful fetch.
  const [errorDismissed, setErrorDismissed] = useState(false);
  useEffect(() => {
    if (isError) setErrorDismissed(false);
  }, [isError]);
  const showErrorModal = isError && !errorDismissed;

  const handleExport = async () => {
    if (invoices.length === 0) {
      showAlert(t('common.notice'), t('more.invoices.nothingToExport'));
      return;
    }
    try {
      setIsExporting(true);
      const listToExport =
        filteredInvoices.length > 0 ? filteredInvoices : invoices;
      if ((await exportInvoicesToPdf(listToExport)) === 'saved') {
        confirmPdfSaved('كشف الفواتير') // i18n-ok: which file, not shown;
      }
    } catch {
      showAlert(t('common.error'), t('more.invoices.exportFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  // تحميل on a card: that invoice's PDF (it only said «قريباً», QA)
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const handleDownloadOne = async (invoice: InvoiceResponse) => {
    if (downloadingId) return;
    try {
      setDownloadingId(invoice.id);
      const result = await exportInvoicesToPdf([invoice], {
        subtitle: t('more.invoices.number', { number: invoice.invoiceNo }),
        fileName: t('more.invoices.fileName', { number: invoice.invoiceNo }),
      });
      if (result === 'saved') confirmPdfSaved('الفاتورة') // i18n-ok: which file, not shown;
    } catch {
      showAlert(t('common.error'), t('more.invoices.downloadFailed'));
    } finally {
      setDownloadingId(null);
    }
  };

  const formatDateArabic = (dateStr: string | null | undefined) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      const monthsArabic = [
        t('time.month.january'),
        t('time.month.february'),
        t('time.month.march'),
        t('time.month.april'),
        t('time.month.may'),
        t('time.month.june'),
        t('time.month.july'),
        t('time.month.august'),
        t('time.month.september'),
        t('time.month.october'),
        t('time.month.november'),
        t('time.month.december'),
      ];
      return `${date.getDate()} ${monthsArabic[date.getMonth()]} ${date.getFullYear()}`;
    } catch {
      return '';
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (activeTab === 'ALL') return true;
    return inv.status === activeTab;
  });

  const getStatusBadgeStyle = (status: InvoiceStatus) => {
    switch (status) {
      case 'PAID':
        return {
          bg: 'bg-[#E5FFE8]',
          text: 'text-[#018B1B]',
          label: t('more.invoices.paid'),
        };
      case 'OVERDUE':
        return {
          bg: 'bg-[#EEEEEE]',
          text: 'text-[#6B6A6A]',
          label: t('more.invoices.expired'),
        };
      case 'CANCELLED':
        return {
          bg: 'bg-[#FFEBEB]',
          text: 'text-[#9C1E28]',
          label: t('more.invoices.cancelled'),
        };
      default:
        return {
          bg: 'bg-gray-50 border border-gray-100',
          text: 'text-gray-600',
          label: t('more.invoices.pending'),
        };
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      {/* --- 1. Header --- */}
      <View className="flex-row items-center justify-between px-5 py-4">
        {/* Back Button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => router.back()}
          className="w-8 items-end"
        >
          <Feather name={BACK_CHEVRON} size={24} color="#111111" />
        </TouchableOpacity>
        {/* Title */}
        <Text className="font-cairo-semibold text-lg leading-[24px] text-[#111111]">
          {t('more.menu.invoices')}
        </Text>

        {/* Export / Download Icon */}
        <TouchableOpacity
          activeOpacity={0.7}
          disabled={isExporting}
          onPress={handleExport}
          className="w-8 items-start justify-center"
        >
          {isExporting ? (
            <ActivityIndicator size="small" color="#15304D" />
          ) : (
            <Feather name="download" size={20} color="#111111" />
          )}
        </TouchableOpacity>
      </View>

      {/* --- 2. Filter Tabs --- */}
      <View className="border-b border-gray-100">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 20,
            flexDirection: 'row',
            minWidth: '100%',
          }}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key as any)}
                activeOpacity={0.7}
                className={`relative px-3 py-2 ${
                  isActive ? 'border-b-2 border-[#15304D]' : ''
                }`}
              >
                <Text
                  className={`font-almarai-bold text-[15px] leading-[22px] ${
                    isActive ? 'text-[#15304D]' : 'text-[#6B6A6A]'
                  }`}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* --- 3. Body Content --- */}
      {isLoading ? (
        <View className="px-5 pt-4">
          {[1, 2, 3, 4].map((key) => (
            <ListRowSkeleton key={key} showIcon={false} />
          ))}
        </View>
      ) : filteredInvoices.length > 0 ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="w-full flex-1 bg-gray-50/30"
          contentContainerStyle={{
            paddingBottom: 40,
            paddingHorizontal: 20,
            paddingTop: 16,
          }}
        >
          <View className="w-full gap-4">
            {filteredInvoices.map((invoice) => {
              const badge = getStatusBadgeStyle(invoice.status);
              return (
                <View
                  key={invoice.id}
                  className="w-full flex-1 rounded-md border border-[#ECECEC] bg-white p-4 shadow-sm shadow-gray-100"
                >
                  {/* Top Block: Title, Status and Price */}
                  <View className="flex-row items-center justify-between">
                    {/* Invoice ID & Package details */}
                    <View className="items-start gap-1">
                      <Text className="font-cairo-semibold text-[14px] text-[#111111]">
                        {invoice.planName} • {invoice.invoiceNo}
                      </Text>
                      <View className="flex-row items-center gap-1">
                        {invoice.planDetails && (
                          <Text className="font-cairo text-[12px] text-[#6B6A6A]">
                            {invoice.planDetails}
                          </Text>
                        )}
                        {/* Status Badge */}
                        <View
                          className={`rounded-full px-3 py-0.5 ${badge.bg}`}
                        >
                          <Text
                            className={`font-cairo-medium text-[11px] leading-[18px] ${badge.text}`}
                          >
                            {badge.label}
                          </Text>
                        </View>
                      </View>
                    </View>
                    {/* Price Tag (Left in absolute visual but standard for Arabic numbers) */}
                    <Text className="font-cairo-semibold text-[16px] text-[#111111]">
                      {invoice.amount} {t('more.kwd')}
                    </Text>
                  </View>

                  {/* Horizontal Divider */}
                  <View className="my-2 h-[1px] bg-gray-100/80" />

                  {/* Bottom Block: Info note & Action Button */}
                  <View className="flex-row items-center justify-between">
                    {/* Info Statement (Right) */}
                    <Text className="font-cairo-medium text-[12px] text-[#111111]">
                      {invoice.status === 'PAID' &&
                        t('more.invoices.paidOn', { date: formatDateArabic(invoice.paidAt) })}
                      {invoice.status === 'OVERDUE' &&
                        t('more.invoices.dueOn', { date: formatDateArabic(invoice.dueDate) })}
                      {invoice.status === 'CANCELLED' &&
                        invoice.delayDays &&
                        t('more.invoices.overdue', { count: invoice.delayDays })}
                    </Text>
                    {/* Left: pay (when due) and download, which every
                        invoice has, not only paid ones (owner) */}
                    <View className="flex-row items-center gap-4">
                      {invoice.status === 'OVERDUE' && (
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() =>
                            showAlert(t('more.invoices.payment'), t('more.invoices.toPayment'))
                          }
                        >
                          <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
                            {t('more.invoices.payNow')}
                          </Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        testID={`invoice-download-${invoice.id}`}
                        activeOpacity={0.7}
                        disabled={!!downloadingId}
                        onPress={() => handleDownloadOne(invoice)}
                        className="flex-row items-center gap-1.5"
                      >
                        {downloadingId === invoice.id ? (
                          <ActivityIndicator size="small" color="#15304D" />
                        ) : (
                          <Feather name="download" size={14} color="#15304D" />
                        )}
                        <Text className="font-cairo-bold text-[13px] text-[#15304D]">
                          {t('more.invoices.download')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      ) : (
        /* Empty State View */
        <View className="flex-1 items-center justify-center px-6">
          {/* Centered Illustration */}
          <View className="mb-6 items-center justify-center">
            <InvoicesEmptyIcon size={112} />
          </View>

          {/* Texts */}
          <Text className="mb-2 font-cairo-bold text-lg text-[#111111]">
            {t('more.invoices.empty')}
          </Text>
          <Text className="text-center font-cairo-medium text-[14px] leading-[22px] text-[#6B6A6A]">
            {t('more.invoices.emptyHint')}
          </Text>

          {/* Action Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push(getIdentityPlansRoute(identityType))}
            className="h-[44px] w-full items-center justify-center rounded-full bg-[#15304D]"
          >
            <Text className="font-cairo-semibold text-[14px] leading-[22px] text-white">
              {t('more.browsePlans')}
            </Text>
          </TouchableOpacity>
        </View>
      )}
      <ConnectionErrorModal
        visible={showErrorModal}
        onClose={() => setErrorDismissed(true)}
        onRetry={refetch}
        isLoading={isFetching}
      />
    </SafeAreaView>
  );
}
