import { ScrollView, Text, TouchableOpacity } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

interface PillsProps<K extends string> {
  options: { key: K; label: string }[];
  selected: K;
  onSelect: (key: K) => void;
  testID?: string;
}

// الكل / نشطون / … : the chosen one has a gold outline, the rest grey
export default function Pills<K extends string>({
  options,
  selected,
  onSelect,
  testID = 'pills',
}: PillsProps<K>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 0 }}
    >
      {options.map((o) => {
        const on = o.key === selected;
        return (
          <TouchableOpacity
            key={o.key}
            testID={`${testID}-${o.key}`}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(o.key)}
            className={`h-8 items-center justify-center rounded-2xl px-[14px] ${
              on ? 'border-[0.5px] border-[#C5A36D]' : 'bg-[#F5F7F9]'
            }`}
          >
            <Text
                style={TEXT_DIR} className="font-cairo text-[14px] text-[#111111]">
              {o.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
