import { Text, View } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

interface FieldLabelProps {
  text: string;
  required?: boolean;
}

export default function FieldLabel({ text, required = true }: FieldLabelProps) {
  return (
    <View className="flex-row items-center">
      {/* The * nested in the same Text, so Android doesn't wrap the label */}
      <Text
        className="font-cairo-medium text-[14px] text-[#111111]"
        style={TEXT_DIR}
      >
        {text}
        {required && <Text className="text-[#D12121]"> *</Text>}
      </Text>
    </View>
  );
}
