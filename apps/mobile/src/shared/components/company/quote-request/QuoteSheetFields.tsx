import { Feather } from '@expo/vector-icons';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import {
  Keyboard,
  type LayoutChangeEvent,
  Platform,
  Text,
  View,
} from 'react-native';

import {
  PLACEHOLDER_COLOR,
  requestQuoteInputStyle,
} from '@/features/individual/components/request-quote/styles';
import RequirementMark from '@/shared/components/ui/RequirementMark';
import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { TEXT_DIR } from '@/shared/utils/rtlText';

// The popup's text fields use BottomSheetTextInput, so the sheet moves
// with the keyboard; they share the quote screen's input style

interface PriceRangeProps {
  priceFrom: string;
  priceTo: string;
  onPriceFromChange: (val: string) => void;
  onPriceToChange: (val: string) => void;
  keyboardAccessoryId: string;
}

export function QuotePriceRangeFields({
  priceFrom,
  priceTo,
  onPriceFromChange,
  onPriceToChange,
  keyboardAccessoryId,
}: PriceRangeProps) {
  const accessory = Platform.OS === 'ios' ? keyboardAccessoryId : undefined;
  return (
    <View className="mb-6 w-full">
      <View className="mb-2 flex-row items-center gap-1">
        <Text
          className="font-cairo-medium text-[14px] text-[#111111]"
          style={TEXT_DIR}
        >
          {t('quoteRequest.priceRange')}
          <RequirementMark optional />
        </Text>
        <Feather name="info" size={13} color="#94A3B8" />
      </View>
      <View className="flex-row gap-3">
        {/* «من» first: the row runs right to left, so it sits on the right
            and reads «من … الى» (QA: «الى» was on the right) */}
        <View className="flex-1">
          <BottomSheetTextInput
            value={priceFrom}
            onChangeText={(text) => (onPriceFromChange)(latinDigits(text))}
            placeholder={t('common.from')}
            placeholderTextColor={PLACEHOLDER_COLOR}
            keyboardType="numeric"
            returnKeyType="done"
            onSubmitEditing={() => Keyboard.dismiss()}
            inputAccessoryViewID={accessory}
            style={requestQuoteInputStyle}
          />
        </View>
        <View className="flex-1">
          <BottomSheetTextInput
            value={priceTo}
            onChangeText={(text) => (onPriceToChange)(latinDigits(text))}
            placeholder={t('common.toPlain')}
            placeholderTextColor={PLACEHOLDER_COLOR}
            keyboardType="numeric"
            returnKeyType="done"
            onSubmitEditing={() => Keyboard.dismiss()}
            inputAccessoryViewID={accessory}
            style={requestQuoteInputStyle}
          />
        </View>
      </View>
    </View>
  );
}

interface DescriptionProps {
  value: string;
  onChange: (text: string) => void;
  keyboardAccessoryId: string;
  // Keeps the box above the keyboard (useScrollFieldAboveKeyboard)
  onLayout?: (e: LayoutChangeEvent) => void;
  onFocus?: () => void;
}

export function QuoteDescriptionField({
  value,
  onChange,
  keyboardAccessoryId,
  onLayout,
  onFocus,
}: DescriptionProps) {
  return (
    <View className="mb-6 w-full" onLayout={onLayout}>
      <Text
        className="mb-2 font-cairo-medium text-[14px] text-[#111111]"
        style={TEXT_DIR}
      >
        {t('quoteRequest.description')}
        <RequirementMark required />
      </Text>
      <BottomSheetTextInput
        testID="quote-description"
        value={value}
        onChangeText={onChange}
        onFocus={onFocus}
        placeholder={t('quoteRequest.descriptionPlaceholder')}
        placeholderTextColor={PLACEHOLDER_COLOR}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        inputAccessoryViewID={
          Platform.OS === 'ios' ? keyboardAccessoryId : undefined
        }
        style={[requestQuoteInputStyle, { height: 100, paddingTop: 12 }]}
      />
    </View>
  );
}
