import { Feather } from '@expo/vector-icons';
import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useMemo } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import { t } from '@/shared/i18n';

import type { InvoicesMode } from '../types';
import InvoiceReceipt from './InvoiceReceipt';
import SheetBackdrop from './SheetBackdrop';

interface InvoiceDetailsSheetProps {
  invoice: ServiceInvoice | null;
  mode: InvoicesMode;
  isExporting: boolean;
  onDownload: (invoice: ServiceInvoice) => void;
  onShare: (invoice: ServiceInvoice) => void;
  // Client only: remove it from their list (asks first)
  onDelete?: (invoice: ServiceInvoice) => void;
  // Company only: record the payment
  onMarkPaid?: (invoice: ServiceInvoice) => void;
  isMarkingPaid?: boolean;
  // Company only: «حذف» cancels an unpaid invoice (asks first)
  onCancel?: (invoice: ServiceInvoice) => void;
  isCancelling?: boolean;
}

function ActionButton({
  testID,
  label,
  icon,
  onPress,
  variant,
  disabled = false,
  loading = false,
}: {
  testID: string;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  variant: 'primary' | 'outline' | 'danger';
  disabled?: boolean;
  loading?: boolean;
}) {
  const box = {
    primary: 'bg-[#15304D]',
    outline: 'border border-[#E2E8F0] bg-white',
    danger: 'border border-[#9C1E28] bg-white',
  }[variant];
  const color = { primary: '#FFFFFF', outline: '#111111', danger: '#9C1E28' }[
    variant
  ];
  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.8}
      disabled={disabled || loading}
      onPress={onPress}
      className={`h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-full ${box} ${
        disabled ? 'opacity-60' : ''
      }`}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <>
          <Feather name={icon} size={15} color={color} />
          <Text className="font-cairo-semibold text-[13px]" style={{ color }}>
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

// تفاصيل الفاتورة (Figma 11180-36351): the receipt, then تحميل / مشاركة
// and حذف: the client removes it from their list; the company cancels it
// (unpaid only) and can mark it paid. A cancelled one says «ملغاة».
const InvoiceDetailsSheet = forwardRef<BottomSheetModal, InvoiceDetailsSheetProps>(
  (
    {
      invoice,
      mode,
      isExporting,
      onDownload,
      onShare,
      onDelete,
      onMarkPaid,
      isMarkingPaid = false,
      onCancel,
      isCancelling = false,
    },
    ref,
  ) => {
    const snapPoints = useMemo(() => ['88%'], []);
    const insets = useSafeAreaInsets();
    const dismiss = useCallback(() => {
      if (ref && 'current' in ref) ref.current?.dismiss();
    }, [ref]);

    return (
      <BottomSheetModal
        ref={ref}
        index={0}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        backdropComponent={SheetBackdrop}
        handleIndicatorStyle={{ backgroundColor: '#111111', width: 44 }}
        backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 24 }}
      >
        <View className="flex-row items-center justify-between px-5 pb-3">
          <Text className="font-cairo-semibold text-lg text-[#111111]">
            {t('serviceInvoices.details')}
          </Text>
          <TouchableOpacity
            testID="invoice-details-close"
            activeOpacity={0.7}
            onPress={dismiss}
            className="p-1"
          >
            <Feather name="x" size={20} color="#111111" />
          </TouchableOpacity>
        </View>

        {invoice && (
          <>
            <BottomSheetScrollView
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16 }}
              showsVerticalScrollIndicator={false}
            >
              {invoice.cancelledAt && (
                <View
                  testID="invoice-details-cancelled"
                  className="mb-3 flex-row items-center justify-center gap-1.5 rounded-lg bg-[#FDECEC] py-2"
                >
                  <Feather name="slash" size={14} color="#9C1E28" />
                  <Text className="font-cairo-semibold text-[13px] text-[#9C1E28]">
                    {t('serviceInvoices.cancelled')}
                  </Text>
                </View>
              )}
              <InvoiceReceipt invoice={invoice} />
            </BottomSheetScrollView>

            {/* Clear of the home indicator / nav bar */}
            <View
              className="gap-2 border-t border-[#F1F1F1] px-5 pt-3"
              style={{ paddingBottom: insets.bottom + 16 }}
            >
              {mode === 'company' &&
                onMarkPaid &&
                !invoice.paidAt &&
                !invoice.cancelledAt && (
                  <View className="flex-row">
                    <ActionButton
                      testID="invoice-details-mark-paid"
                      label={t('serviceInvoices.markPaid')}
                      icon="check-circle"
                      variant="outline"
                      loading={isMarkingPaid}
                      disabled={isCancelling}
                      onPress={() => onMarkPaid(invoice)}
                    />
                  </View>
                )}
              <View className="flex-row gap-2">
                <ActionButton
                  testID="invoice-details-download"
                  label={t('more.invoices.download')}
                  icon="download"
                  variant="primary"
                  loading={isExporting}
                  onPress={() => onDownload(invoice)}
                />
                <ActionButton
                  testID="invoice-details-share"
                  label={t('officeApp.market.share')}
                  icon="share-2"
                  variant="outline"
                  disabled={isExporting}
                  onPress={() => onShare(invoice)}
                />
                {mode === 'client' && onDelete && (
                  <ActionButton
                    testID="invoice-details-delete"
                    label={t('officeApp.delete')}
                    icon="trash-2"
                    variant="danger"
                    onPress={() => onDelete(invoice)}
                  />
                )}
                {mode === 'company' &&
                  onCancel &&
                  !invoice.paidAt &&
                  !invoice.cancelledAt && (
                    <ActionButton
                      testID="invoice-details-cancel"
                      label={t('officeApp.delete')}
                      icon="trash-2"
                      variant="danger"
                      loading={isCancelling}
                      disabled={isMarkingPaid}
                      onPress={() => onCancel(invoice)}
                    />
                  )}
              </View>
            </View>
          </>
        )}
      </BottomSheetModal>
    );
  },
);

InvoiceDetailsSheet.displayName = 'InvoiceDetailsSheet';

export default InvoiceDetailsSheet;
