import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { BACK_CHEVRON } from '@/shared/utils/rtlText';

interface ChangePasswordHeaderProps {
  onBack: () => void;
  title?: string;
}

export const ChangePasswordHeader: React.FC<ChangePasswordHeaderProps> = ({
  onBack,
  title = t('more.menu.changePassword'),
}) => {
  return (
    <View className="flex-row items-center justify-between border-b border-gray-50 px-5 py-4">
      <TouchableOpacity onPress={onBack} className="w-8">
        <Feather name={BACK_CHEVRON} size={24} color="#111111" />
      </TouchableOpacity>
      <Text
        numberOfLines={1}
        className="flex-1 text-center font-cairo-semibold text-lg leading-[24px] text-[#111111]"
      >
        {title}
      </Text>
      <View className="w-8" />
    </View>
  );
};

export default ChangePasswordHeader;
