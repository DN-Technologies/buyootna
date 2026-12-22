import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import RequirementMark from '@/shared/components/ui/RequirementMark';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

export interface DatePickerGroupProps {
  startDate: string;
  endDate: string;
  onStartPress: () => void;
  onEndPress: () => void;
  // Both dates are optional in the alert form: shows "(اختياري)" on each
  optional?: boolean;
}

export default function DatePickerGroup({
  startDate,
  endDate,
  onStartPress,
  onEndPress,
  optional,
}: DatePickerGroupProps) {
  return (
    <View className="mb-6 w-full flex-row gap-3">
      {/* From first: the row is RTL, so it reads right-to-left من ← الى */}
      {/* Date From (التاريخ من) */}
      <View className="flex-1">
        <Text
          className="mb-1 font-cairo text-sm leading-[22px] text-[#111111]"
          style={TEXT_DIR}
        >
          {t('sharedUi.filters.dateFrom')}
          <RequirementMark optional={optional} />
        </Text>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onStartPress}
          className="h-[40px] flex-row items-center justify-between rounded-md border border-gray-200 bg-white px-4"
        >
          <Feather name="calendar" size={16} color="#979797" />
          <Text
            className={`font-cairo text-[13px] leading-[22px] ${startDate ? 'text-[#111111]' : 'text-[#979797]'}`}
            style={TEXT_DIR}
          >
            {startDate || '12/6'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Date To (التاريخ الى) */}
      <View className="flex-1">
        <Text
          className="mb-1 font-cairo text-sm leading-[22px] text-[#111111]"
          style={TEXT_DIR}
        >
          {t('sharedUi.filters.dateTo')}
          <RequirementMark optional={optional} />
        </Text>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onEndPress}
          className="h-[40px] flex-row items-center justify-between rounded-md border border-gray-200 bg-white px-4"
        >
          <Feather name="calendar" size={16} color="#979797" />
          <Text
            className={`font-cairo text-[13px] leading-[22px] ${endDate ? 'text-[#111111]' : 'text-[#979797]'}`}
            style={TEXT_DIR}
          >
            {endDate || '12/6'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
