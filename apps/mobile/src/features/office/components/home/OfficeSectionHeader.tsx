import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface OfficeSectionHeaderProps {
  title: string;
  actionText?: string;
  onPressAction?: () => void;
}

export default function OfficeSectionHeader({
  title,
  actionText = t('more.balance.viewAll'),
  onPressAction,
}: OfficeSectionHeaderProps) {
  return (
    // RTL: the title (first) on the right, «عرض الكل» on the left
    <View className="flex-row items-center justify-between pb-3 pt-2">
      <Text
        className="font-almarai-bold text-[18px] text-black"
        style={TEXT_DIR}
      >
        {title}
      </Text>
      {onPressAction ? (
        <TouchableOpacity
          onPress={onPressAction}
          className="rounded-full px-2 py-1"
          accessibilityRole="button"
          accessibilityLabel={`${actionText} ${title}`}
        >
          <Text
            className="font-cairo-semibold text-[14px] text-[#15304D]"
            style={TEXT_DIR}
          >
            {actionText}
          </Text>
        </TouchableOpacity>
      ) : (
        <View />
      )}
    </View>
  );
}
