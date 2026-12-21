import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { BACK_CHEVRON } from '@/shared/utils/rtlText';

// Figma 1684:60146
export default function SettingsHeader({ onBack }: { onBack: () => void }) {
  return (
    <View className="flex-row items-center justify-between border-b border-gray-50 px-5 py-4">
      <TouchableOpacity
        testID="settings-back-button"
        onPress={onBack}
        className="w-8"
      >
        <Feather name={BACK_CHEVRON} size={24} color="#111111" />
      </TouchableOpacity>
      <Text className="font-cairo-semibold text-lg leading-[24px] text-[#111111]">
        {t('more.menu.settings')}
      </Text>
      <View className="w-8" />
    </View>
  );
}
