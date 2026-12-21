import { Image } from 'expo-image';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { MIRROR_IN_LTR } from '@/shared/utils/rtlText';

interface EditListingHeaderProps {
  onBack: () => void;
}

export default function EditListingHeader({ onBack }: EditListingHeaderProps) {
  return (
    <View className="flex-row items-center justify-between px-5 py-4">
      <TouchableOpacity
        onPress={onBack}
        className="h-8 w-8 items-center justify-center"
      >
        <Image
          source={require('@/assets/icons/arrow-back.svg')}
          style={{ width: 12, height: 16, ...MIRROR_IN_LTR }}
        />
      </TouchableOpacity>
      <Text className="font-cairo-bold text-lg text-[#111111]">
        {t('editListing.editAd')}
      </Text>
      <View className="w-8" />
    </View>
  );
}
