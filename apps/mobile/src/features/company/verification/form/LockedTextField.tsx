import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { INPUT, RTL } from './styles';

/** A value that stays as verified: greyed, with a padlock (Figma 10541:181427). */
export default function LockedTextField({
  testID,
  label,
  value,
}: {
  testID: string;
  label: string;
  value: string;
}) {
  return (
    <View className="w-full gap-3">
      <Text className="font-cairo-medium text-[14px] text-[#A0A0A0]" style={RTL}>
        {label}
      </Text>
      <View
        testID={testID}
        accessibilityState={{ disabled: true }}
        className={`${INPUT} gap-2`}
        style={{ borderWidth: 0.5 }}
      >
        <Text
          numberOfLines={1}
          className="flex-1 font-cairo-regular text-[14px] text-[#979797]"
          style={RTL}
        >
          {value}
        </Text>
        <Image
          source={require('@/assets/icons/services/lock.svg')}
          style={{ width: 18, height: 18 }}
          contentFit="contain"
        />
      </View>
    </View>
  );
}
