import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { latinDigits } from '@/shared/utils/latinDigits';

interface SheetFieldProps {
  label?: string;
  required?: boolean;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  multiline?: boolean;
  testID: string;
  error?: string | null;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'number-pad';
  maxLength?: number;
  icon?: ReactNode;
}

/**
 * Figma NewInput inside a sheet (label with a red *, white box, #ECECEC
 * border, 8px radius); typed digits become English digits (owner).
 */
export default function SheetField({
  label,
  required = true,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  testID,
  error,
  keyboardType = 'default',
  maxLength,
  icon,
}: SheetFieldProps) {
  return (
    <View className="w-full gap-3">
      {label && (
        <Text
          className="font-cairo-medium text-[14px] text-[#111111]"
          style={{ writingDirection: 'rtl' }}
        >
          {label}
          {required && <Text
                style={{ writingDirection: 'rtl' }} className="text-[#D12121]">*</Text>}
        </Text>
      )}
      <View
        className={`w-full flex-row rounded-lg border bg-white px-3 ${
          multiline ? 'h-[200px] items-start py-3' : 'h-[46px] items-center'
        }`}
        style={{ borderColor: error ? '#EF4444' : '#ECECEC' }}
      >
        <BottomSheetTextInput
          testID={testID}
          value={value}
          onChangeText={(t) => onChangeText(latinDigits(t))}
          placeholder={placeholder}
          placeholderTextColor="#979797"
          multiline={multiline}
          keyboardType={keyboardType}
          maxLength={maxLength}
          autoCapitalize="none"
          textAlign="right"
          textAlignVertical={multiline ? 'top' : 'center'}
          style={{
            flex: 1,
            height: '100%',
            fontFamily: 'Cairo_400Regular',
            fontSize: 14,
            color: '#111111',
            writingDirection: 'rtl',
            textAlign: 'right',
          }}
        />
        {icon && <View style={{ marginStart: 8 }}>{icon}</View>}
      </View>
      {error ? (
        <Text
                style={{ writingDirection: 'rtl' }} className="font-cairo text-[12px] text-[#EF4444]">{error}</Text>
      ) : null}
    </View>
  );
}
