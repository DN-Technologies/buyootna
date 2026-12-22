import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface SectionHeaderProps {
  title: string;
  onPressViewAll?: () => void;
}

export default function SectionHeader({
  title,
  onPressViewAll,
}: SectionHeaderProps) {
  return (
    <View className="flex-row items-center justify-between">
      <Text
        className="font-almarai-bold text-[18px] text-black"
        style={TEXT_DIR}
      >
        {title}
      </Text>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onPressViewAll}
        className="rounded-full px-2 py-1"
      >
        <Text className="font-cairo-semibold text-[14px] leading-[21px] text-[#15304D]">
          {t('more.balance.viewAll')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
