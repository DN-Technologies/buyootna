import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Text, View } from 'react-native';

import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

export interface RangeInputGroupProps {
  title: string;
  minValue: string;
  maxValue: string;
  onMinChange: (val: string) => void;
  onMaxChange: (val: string) => void;
  placeholderSuffix?: string; // e.g., 'د.ك' or 'م²'
}

export default function RangeInputGroup({
  title,
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
  placeholderSuffix = '',
}: RangeInputGroupProps) {
  return (
    <View className="mb-6 w-full">
      <Text
        className="mb-1 font-cairo text-sm text-[#111111]"
        style={TEXT_DIR}
      >
        {title}
      </Text>

      <View className="flex-row gap-3">
        {/* MAX Input */}
        <View className="h-[40px] flex-1 flex-row items-center justify-between rounded-md border border-[#D7D7D7] bg-white px-4 py-1.5">
          <BottomSheetTextInput
            className="h-10 flex-1 font-cairo leading-[24px] text-[#111111]"
            style={CONTENT_TEXT}
            placeholder={t('sharedUi.filters.max')}
            placeholderTextColor="#D1D5DB"
            keyboardType="numeric"
            value={maxValue}
            onChangeText={(text) => (onMaxChange)(latinDigits(text))}
          />
          <Text className="font-cairo text-xs leading-[22px] text-[#989898]">
            {placeholderSuffix}
          </Text>
        </View>

        {/* MIN Input */}
        <View className="h-[40px] flex-1 flex-row items-center justify-between rounded-md border border-[#D7D7D7] bg-white px-4 py-1.5">
          <BottomSheetTextInput
            className="h-10 flex-1 font-cairo leading-[24px] text-[#111111]"
            style={CONTENT_TEXT}
            placeholder={t('sharedUi.filters.min')}
            placeholderTextColor="#D1D5DB"
            keyboardType="numeric"
            value={minValue}
            onChangeText={(text) => (onMinChange)(latinDigits(text))}
          />
          <Text className="font-cairo text-xs leading-[22px] text-[#989898]">
            {placeholderSuffix}
          </Text>
        </View>
      </View>
    </View>
  );
}
