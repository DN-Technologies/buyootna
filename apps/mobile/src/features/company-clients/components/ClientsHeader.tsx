import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { MIRROR_IN_RTL } from '@/shared/utils/rtlText';

interface Props {
  title: string;
  onBack: () => void;
  // ⋮ (the client's menu on its page)
  onMore?: () => void;
  right?: ReactNode;
}

// The «قائمة العملاء» pages' title bar: ‹ back on the right, ⋮ on the left
export default function ClientsHeader({ title, onBack, onMore }: Props) {
  return (
    <View className="h-[52px] flex-row items-center justify-between px-4 py-1.5">
      <TouchableOpacity
        testID="clients-back"
        activeOpacity={0.7}
        onPress={onBack}
        hitSlop={8}
        className="h-8 w-8 items-center justify-center"
      >
        {/* Figma flips the arrow to point at the start (right) edge */}
        <Image
          source={require('@/assets/icons/clients/back.svg')}
          style={{ width: 20, height: 20, ...MIRROR_IN_RTL }}
        />
      </TouchableOpacity>
      <Text
        className="flex-1 text-center font-cairo-semibold text-[18px] leading-[24px] text-[#111111]"
        numberOfLines={1}
      >
        {title}
      </Text>
      {onMore ? (
        <TouchableOpacity
          testID="clients-more"
          activeOpacity={0.7}
          onPress={onMore}
          hitSlop={8}
          className="h-8 w-8 items-center justify-center"
        >
          <Image
            source={require('@/assets/icons/clients/more.svg')}
            style={{ width: 32, height: 32 }}
          />
        </TouchableOpacity>
      ) : (
        <View className="h-8 w-8" />
      )}
    </View>
  );
}
