import { Text, TouchableOpacity, View } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

interface ChoiceChipsProps {
  options: { id: string; label: string }[];
  selected: string[];
  onToggle: (id: string) => void;
  testID: string;
}

/** Wrapping chips; the chosen ones have the gold outline («قائمة العملاء»). */
export default function ChoiceChips({ options, selected, onToggle, testID }: ChoiceChipsProps) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((o) => {
        const on = selected.includes(o.id);
        return (
          <TouchableOpacity
            key={o.id}
            testID={`${testID}-${o.id}`}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onToggle(o.id)}
            className={`h-8 items-center justify-center rounded-2xl px-[14px] ${
              on ? 'border border-[#C5A36D] bg-[#FBF6EC]' : 'bg-[#F5F7F9]'
            }`}
          >
            <Text style={TEXT_DIR} className="font-cairo text-[14px] text-[#111111]">
              {o.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
