import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

export interface MapMenuOption {
  id: string;
  label: string;
}

interface MapDropdownMenuProps {
  options: MapMenuOption[];
  // '' is «الكل»
  selectedId: string;
  onSelect: (id: string) => void;
  testID?: string;
}

const ALL = { id: '', label: t('common.all') };

/**
 * Figma 221:16943 (المحافظة) and 221:17068 (المنطقة): a white card under the
 * chip, «الكل» first; the chosen row is bold navy on #F9FAFE.
 */
export default function MapDropdownMenu({
  options,
  selectedId,
  onSelect,
  testID,
}: MapDropdownMenuProps) {
  return (
    <View
      testID={testID}
      className="w-[162px] rounded-[10px] bg-white"
      style={{
        maxHeight: 422,
        shadowColor: '#212529',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 6,
      }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 6, gap: 2 }}
        showsVerticalScrollIndicator={false}
      >
        {[ALL, ...options].map((option) => {
          const chosen = option.id === selectedId;
          return (
            <TouchableOpacity
              key={option.id || 'all'}
              testID={`${testID}-option-${option.id || 'all'}`}
              activeOpacity={0.7}
              onPress={() => onSelect(option.id)}
              className={`h-[34px] justify-center rounded-[8px] px-3 ${chosen ? 'bg-[#F9FAFE]' : ''}`}
            >
              <Text
                numberOfLines={1}
                className={`text-[14px] leading-[21px] ${
                  chosen ? 'font-cairo-bold text-[#15304D]' : 'font-cairo text-[#111111]'
                }`}
                style={TEXT_DIR}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}
