import { Text, TextInput, View } from 'react-native';

import RequirementMark from '@/shared/components/ui/RequirementMark';
import { latinDigits } from '@/shared/utils/latinDigits';
import { CONTENT_TEXT, INPUT_ALIGN_CLASS, TEXT_DIR } from '@/shared/utils/rtlText';

export interface LabeledNumberInputProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  maxLength?: number;
  required?: boolean;
  optional?: boolean;
}

// Numeric text field with a label, used for price / rent / area / years
export default function LabeledNumberInput({
  label,
  placeholder,
  value,
  onChangeText,
  maxLength,
  required,
  optional,
}: LabeledNumberInputProps) {
  return (
    <View className="flex-1">
      <Text
        className="mb-1 font-cairo text-sm text-[#111111]"
        style={TEXT_DIR}
      >
        {label}
        <RequirementMark required={required} optional={optional} />
      </Text>
      <View className="h-[40px] justify-center rounded-md border border-[#ECECEC] bg-white px-4">
        <TextInput
          className={`h-10 ${INPUT_ALIGN_CLASS} font-cairo text-[13px] text-[#111111]`}
          placeholder={placeholder}
          placeholderTextColor="#D1D5DB"
          keyboardType="numeric"
          // Not a credential field: stop OS autofill from offering saved
          // email/password suggestions on price/area inputs (QA)
          autoComplete="off"
          textContentType="none"
          importantForAutofill="no"
          maxLength={maxLength}
          value={value}
          onChangeText={(text) => (onChangeText)(latinDigits(text))}
          style={CONTENT_TEXT}
        />
      </View>
    </View>
  );
}
