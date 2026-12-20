import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { View } from 'react-native';

import { latinDigits } from '@/shared/utils/latinDigits';
import { INPUT_ALIGN, INPUT_DIR } from '@/shared/utils/rtlText';

/**
 * A short multiline box inside a sheet (SheetField's look, 110pt instead
 * of 200): with the keyboard up, the box and the send button above it stay
 * in view on a phone.
 */
export default function TextBox({
  value,
  onChangeText,
  placeholder,
  maxLength,
  testID,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  maxLength: number;
  testID: string;
}) {
  return (
    <View className="h-[110px] w-full rounded-lg border border-[#ECECEC] bg-white px-3 py-2">
      <BottomSheetTextInput
        testID={testID}
        value={value}
        onChangeText={(t) => onChangeText(latinDigits(t))}
        placeholder={placeholder}
        placeholderTextColor="#979797"
        multiline
        maxLength={maxLength}
        textAlign={INPUT_ALIGN}
        textAlignVertical="top"
        style={{
          flex: 1,
          fontFamily: 'Cairo_400Regular',
          fontSize: 14,
          color: '#111111',
          ...INPUT_DIR,
        }}
      />
    </View>
  );
}
