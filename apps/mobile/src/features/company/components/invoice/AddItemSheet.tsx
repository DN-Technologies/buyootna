import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useMemo, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { MinusIcon, PlusIcon } from '@/assets/icons/company-add';
import CompanySheetHeader from '@/features/company/components/CompanySheetHeader';
import SafeBottomSheetView from '@/shared/components/ui/SafeBottomSheetView';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { formatNumber } from '@/shared/utils/formatNumber';
import { latinDigits } from '@/shared/utils/latinDigits';
import { CONTENT_TEXT, INPUT_ALIGN_CLASS, TEXT_DIR } from '@/shared/utils/rtlText';

import FieldLabel from './FieldLabel';
import type { InvoiceItem } from './InvoiceItemsStep';

const inputClassName =
  `h-[46px] w-full rounded-[8px] border border-[#ECECEC] bg-white px-3 ${INPUT_ALIGN_CLASS} font-cairo text-[14px] text-[#111111]`;

interface AddItemSheetProps {
  /** Called with a validated item when the user presses اضافة. */
  onAdd: (item: InvoiceItem) => void;
}

const AddItemSheet = forwardRef<BottomSheetModal, AddItemSheetProps>(
  ({ onAdd }, ref) => {
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [qty, setQty] = useState(1);
    const total = useMemo(() => {
      const parsed = parseFloat(price) || 0;
      return parsed * qty;
    }, [price, qty]);

    const renderBackdrop = useCallback(
      (props: any) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          opacity={0.5}
        />
      ),
      [],
    );

    const resetForm = () => {
      setName('');
      setPrice('');
      setQty(1);
    };

    const handleAdd = () => {
      const parsedPrice = parseFloat(price);
      if (!name.trim() || !parsedPrice || parsedPrice <= 0) {
        showAlert(t('companyApp.invoice.missing'), t('companyApp.invoice.itemInvalid'), [
          { text: t('common.ok') },
        ]);
        return;
      }
      onAdd({ name: name.trim(), price: parsedPrice, qty });
      resetForm();
      // @ts-ignore
      ref.current?.dismiss();
    };

    return (
      <BottomSheetModal
        ref={ref}
        index={0}
        enableDynamicSizing={true}
        backdropComponent={renderBackdrop}
        enablePanDownToClose={true}
        handleIndicatorStyle={{
          backgroundColor: '#000000',
          width: 45,
          height: 5,
        }}
        backgroundStyle={{ backgroundColor: '#FFFFFF', borderRadius: 24 }}
        // The sheet rises above the keyboard (its inputs are
        // BottomSheetTextInput, which it tracks). No
        // android_keyboardInputMode="adjustResize": with edge-to-edge the
        // window never resizes, so the sheet would stay under the keyboard.
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <SafeBottomSheetView>
          <View className="gap-4 bg-white pb-6 pt-1">
            <CompanySheetHeader
              title={t('companyApp.invoice.addItem')}
              onClose={() => {
                // @ts-ignore
                ref.current?.dismiss();
              }}
            />

            <View className="gap-4 px-4 pt-2">
              <View className="gap-1.5">
                <FieldLabel text={t('companyApp.invoice.itemName')} />
                <BottomSheetTextInput
                  value={name}
                  onChangeText={(text) => setName(latinDigits(text))}
                  testID="invoice-item-name"
                  placeholder={t('companyApp.invoice.itemPlaceholder')}
                  placeholderTextColor="#979797"
                  className={inputClassName}
                  style={CONTENT_TEXT}
                />
              </View>

              <View className="gap-1.5">
                <FieldLabel text={t('discover.price')} />
                <BottomSheetTextInput
                  value={price}
                  onChangeText={(text) => (setPrice)(latinDigits(text))}
                  testID="invoice-item-price"
                  placeholder={t('companyApp.invoice.pricePlaceholder')}
                  placeholderTextColor="#979797"
                  keyboardType="decimal-pad"
                  className={inputClassName}
                  style={CONTENT_TEXT}
                />
              </View>

              <View className="gap-1.5">
                <FieldLabel text={t('companyApp.invoice.qty')} required={false} />
                {/* More on the right, less on the left */}
                <View className="h-[46px] w-full flex-row items-center justify-between rounded-[6px] border border-[#ECECEC] bg-white px-3">
                  <TouchableOpacity
                    testID="invoice-item-qty-plus"
                    accessibilityLabel={t('companyApp.invoice.qtyUp')}
                    onPress={() => setQty((q) => q + 1)}
                    className="h-8 w-8 items-center justify-center"
                  >
                    <PlusIcon color="#979797" />
                  </TouchableOpacity>
                  <Text
                    testID="invoice-item-qty"
                    className="font-cairo text-[14px] leading-[21px] text-[#111111]"
                  >
                    {qty}
                  </Text>
                  <TouchableOpacity
                    testID="invoice-item-qty-minus"
                    accessibilityLabel={t('companyApp.invoice.qtyDown')}
                    onPress={() => setQty((q) => Math.max(1, q - 1))}
                    className="h-8 w-8 items-center justify-center"
                  >
                    <MinusIcon />
                  </TouchableOpacity>
                </View>
              </View>

              <View className="gap-1.5">
                <FieldLabel text={t('companyApp.invoice.total')} />
                <View className={`${inputClassName} justify-center`}>
                  <Text
                    testID="invoice-item-total"
                    className={`font-cairo text-[14px] ${total > 0 ? 'text-[#111111]' : 'text-[#979797]'}`}
                    style={TEXT_DIR}
                  >
                    {total > 0
                      ? t('common.amountKwd', { amount: formatNumber(total) })
                      : t('companyApp.invoice.itemTotal')}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                testID="invoice-item-submit"
                onPress={handleAdd}
                className="mt-2 h-12 w-full items-center justify-center rounded-[24px] border border-[#15304D] bg-[#15304D]"
              >
                <Text
                  className="font-cairo-semibold text-[14px] leading-[21px] text-white"
                  style={{ letterSpacing: 0.28 }}
                >
                  {t('companyApp.add')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeBottomSheetView>
      </BottomSheetModal>
    );
  },
);

AddItemSheet.displayName = 'AddItemSheet';

export default AddItemSheet;
