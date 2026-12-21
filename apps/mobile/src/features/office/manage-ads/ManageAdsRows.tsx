import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import ServiceSwitch from '@/features/company/components/services/ServiceSwitch';
import { MIRROR_IN_LTR, TEXT_DIR } from '@/shared/utils/rtlText';

export function ManageAdsSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-2">
      <Text
        className="font-cairo-semibold text-[17px] leading-[25.5px] text-black"
        style={TEXT_DIR}
      >
        {title}
      </Text>
      <View className="gap-2">{children}</View>
    </View>
  );
}

export function ManageAdsSwitchRow({
  title,
  value,
  onValueChange,
  testID,
}: {
  title: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  testID: string;
}) {
  return (
    <View className="h-9 flex-row items-center justify-between">
      <Text
        className="font-cairo-medium text-[14px] leading-[21px] text-[#111111]"
        style={TEXT_DIR}
      >
        {title}
      </Text>
      <ServiceSwitch
        large
        testID={testID}
        accessibilityLabel={title}
        value={value}
        onValueChange={onValueChange}
      />
    </View>
  );
}

export function ManageAdsActionRow({
  title,
  icon,
  danger = false,
  disabled,
  onPress,
  testID,
}: {
  title: string;
  icon: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      activeOpacity={0.7}
      disabled={disabled}
      onPress={onPress}
      className="h-11 flex-row items-center justify-between"
    >
      <View className="flex-row items-center gap-2">
        {icon}
        <Text
          className={`font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] ${
            danger ? 'text-[#9C1E28]' : 'text-[#111111]'
          }`}
        >
          {title}
        </Text>
      </View>
      <Image
        source={require('@/assets/icons/manage-ads/chevron.svg')}
        style={{ width: 14, height: 14, ...MIRROR_IN_LTR }}
      />
    </TouchableOpacity>
  );
}
