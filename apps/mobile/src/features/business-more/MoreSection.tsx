import { Image } from 'expo-image';
import type { ComponentType, ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { MIRROR_IN_LTR, TEXT_DIR } from '@/shared/utils/rtlText';

import { MORE_ICON_SIZE, MORE_ICONS, ROW_CHEVRON } from './icons';

/**
 * A «المزيد» group (Figma 11312:199908): its grey title, then the rows on a
 * white card (radius 6, 12 × 8 inside, 2 between rows).
 */
export function MoreSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-3">
      <Text
        className="px-1 font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] text-[#6B6A6A]"
        style={TEXT_DIR}
      >
        {title}
      </Text>
      <View className="gap-0.5 rounded-[6px] bg-white px-3 py-2">{children}</View>
    </View>
  );
}

type RowIcon =
  | { icon: keyof typeof MORE_ICONS; Icon?: never }
  // Rows the frame doesn't have keep the app's icon
  | { icon?: never; Icon: ComponentType<{ color?: string; size?: number }> };

/**
 * A row: the icon (in a 20 box) and the label on the right, the gold
 * chevron on the left; an unread count before the chevron.
 */
export function MoreRow({
  title,
  onPress,
  badgeCount,
  testID,
  ...rest
}: RowIcon & {
  title: string;
  onPress: () => void;
  badgeCount?: number;
  testID?: string;
}) {
  const size = rest.icon ? MORE_ICON_SIZE[rest.icon] : null;
  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      activeOpacity={0.7}
      onPress={onPress}
      className="flex-row items-center justify-between py-2"
    >
      <View className="flex-row items-center gap-2">
        <View className="h-5 w-5 items-center justify-center">
          {rest.icon && size ? (
            <Image
              source={MORE_ICONS[rest.icon]}
              style={{ width: size[0], height: size[1] }}
              contentFit="contain"
            />
          ) : rest.Icon ? (
            <rest.Icon color="#111111" size={18} />
          ) : null}
        </View>
        <Text className="font-cairo-medium text-[14px] leading-[21px] text-[#111111]">
          {title}
        </Text>
      </View>
      <View className="flex-row items-center gap-2.5">
        {badgeCount ? (
          <View className="h-5 min-w-[20px] items-center justify-center rounded-full bg-[#9C1E28] px-1">
            <Text className="font-cairo-bold text-[10px] leading-[14px] text-white">
              {badgeCount}
            </Text>
          </View>
        ) : null}
        <Image
          source={ROW_CHEVRON}
          style={{ width: 12, height: 12, ...MIRROR_IN_LTR }}
          contentFit="contain"
        />
      </View>
    </TouchableOpacity>
  );
}
