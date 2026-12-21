import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import SheetField from '@/features/company-clients/components/SheetField';
import { showAlert } from '@/shared/utils/alert';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import {
  annualRentOf,
  HIGH_YIELD_PCT,
  type InvestmentDraft,
  type InvestmentPeriod,
  readyInvestment,
  yieldPctOf,
} from './investment';
import { INVESTMENT_TEXT } from './strings';

interface Props {
  // The figures already added, or null
  value: InvestmentDraft | null;
  onChange: (value: InvestmentDraft | null) => void;
  // The linked sale ad's price (null: not shown on the ad) and its
  // «مدخول العقار», offered as a monthly rent to start from
  price: number | null;
  suggestedRent: number | null;
}

const PERIODS: InvestmentPeriod[] = ['MONTHLY', 'YEARLY'];

function startText(value: InvestmentDraft | null, suggested: number | null): string {
  if (value) return String(value.rent);
  return suggested && suggested > 0 ? String(suggested) : '';
}

/**
 * Business Stories B8 «فرصة استثمارية»: the expected rent (a month or a
 * year) on the linked sale ad. The price is the ad's own and isn't typed;
 * the yield is previewed here and worked out again by the server. Above
 * 30 % the author confirms the figures first.
 */
const InvestmentEditorSheet = forwardRef<BottomSheetModal, Props>(
  ({ value, onChange, price, suggestedRent }, ref) => {
    const [text, setText] = useState(() => startText(value, suggestedRent));
    const [period, setPeriod] = useState<InvestmentPeriod>(value?.period ?? 'MONTHLY');
    const ready = readyInvestment(text, period);
    const yieldPct = ready ? yieldPctOf(annualRentOf(ready), price) : null;
    const fromListing = !value && !!suggestedRent && text === String(suggestedRent);
    const close = () => {
      if (ref && 'current' in ref) ref.current?.dismiss();
    };
    const save = (draft: InvestmentDraft) => {
      onChange(draft);
      close();
    };

    return (
      <ClientSheet
        ref={ref}
        testID="investment-editor"
        title={INVESTMENT_TEXT.title}
        // Unsaved edits go; it opens again on what was added
        onDismiss={() => {
          setText(startText(value, suggestedRent));
          setPeriod(value?.period ?? 'MONTHLY');
        }}
      >
        <View className="gap-3 pt-2">
          <Text className="text-left font-cairo text-[13px] text-[#6B6A6A]" style={TEXT_DIR}>
            {INVESTMENT_TEXT.hint}
          </Text>
          <View className="flex-row items-center justify-between rounded-lg bg-[#F5F5F5] px-3 py-2">
            <Text className="font-cairo-medium text-[14px] text-[#111111]" style={TEXT_DIR}>
              {INVESTMENT_TEXT.price}
            </Text>
            {price ? (
              <Text testID="investment-price" className="font-cairo-bold text-[15px] text-[#15304D]">
                {INVESTMENT_TEXT.amount(price)}
              </Text>
            ) : null}
          </View>
          {!price && (
            <Text
              testID="investment-no-price"
              className="text-left font-cairo text-[12px] text-[#9C1E28]"
              style={TEXT_DIR}
            >
              {INVESTMENT_TEXT.noPrice}
            </Text>
          )}
          <SheetField
            label={INVESTMENT_TEXT.rent}
            value={text}
            onChangeText={setText}
            placeholder={INVESTMENT_TEXT.rentPlaceholder}
            keyboardType="number-pad"
            maxLength={12}
            testID="investment-rent"
          />
          {fromListing && (
            <Text className="text-left font-cairo text-[12px] text-[#6B6A6A]" style={TEXT_DIR}>
              {INVESTMENT_TEXT.fromListing}
            </Text>
          )}
          <View className="flex-row gap-2">
            {PERIODS.map((p) => {
              const on = p === period;
              return (
                <TouchableOpacity
                  key={p}
                  testID={`investment-period-${p}`}
                  onPress={() => setPeriod(p)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  className={`h-9 flex-1 items-center justify-center rounded-full border ${
                    on ? 'border-[#15304D] bg-[#15304D]' : 'border-[#ECECEC] bg-white'
                  }`}
                >
                  <Text
                    className={`font-cairo-semibold text-[13px] ${on ? 'text-white' : 'text-[#15304D]'}`}
                  >
                    {p === 'MONTHLY' ? INVESTMENT_TEXT.monthly : INVESTMENT_TEXT.yearly}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {ready && (
            <View testID="investment-preview" className="gap-1 rounded-lg border border-[#ECECEC] p-3">
              <View className="flex-row items-center justify-between">
                <Text className="font-cairo text-[13px] text-[#111111]" style={TEXT_DIR}>
                  {`${INVESTMENT_TEXT.annualRent} · ${INVESTMENT_TEXT.estimate}`}
                </Text>
                <Text testID="investment-preview-rent" className="font-cairo-bold text-[14px] text-[#15304D]">
                  {INVESTMENT_TEXT.amount(annualRentOf(ready))}
                </Text>
              </View>
              {yieldPct !== null && (
                <View className="flex-row items-center justify-between">
                  <Text className="font-cairo text-[13px] text-[#111111]" style={TEXT_DIR}>
                    {`${INVESTMENT_TEXT.yield} · ${INVESTMENT_TEXT.estimate}`}
                  </Text>
                  <Text
                    testID="investment-preview-yield"
                    className="font-cairo-bold text-[14px] text-[#15304D]"
                    style={{ writingDirection: 'ltr' }}
                  >
                    {INVESTMENT_TEXT.percent(yieldPct)}
                  </Text>
                </View>
              )}
              <Text className="text-left font-cairo text-[11px] text-[#6B6A6A]" style={TEXT_DIR}>
                {INVESTMENT_TEXT.disclaimer}
              </Text>
            </View>
          )}
          <View className="flex-row gap-3 pt-1">
            {value && (
              <SheetButton
                testID="investment-remove"
                variant="danger"
                label={INVESTMENT_TEXT.clear}
                onPress={() => {
                  onChange(null);
                  close();
                }}
              />
            )}
            <SheetButton
              testID="investment-save"
              label={INVESTMENT_TEXT.save}
              disabled={!ready}
              onPress={() => {
                if (!ready) return;
                if (yieldPct !== null && yieldPct > HIGH_YIELD_PCT) {
                  showAlert(INVESTMENT_TEXT.highYieldTitle, INVESTMENT_TEXT.highYield(yieldPct), [
                    { text: INVESTMENT_TEXT.review, style: 'cancel' },
                    { text: INVESTMENT_TEXT.confirm, onPress: () => save(ready) },
                  ]);
                  return;
                }
                save(ready);
              }}
            />
          </View>
        </View>
      </ClientSheet>
    );
  },
);

InvestmentEditorSheet.displayName = 'InvestmentEditorSheet';

export default InvestmentEditorSheet;
