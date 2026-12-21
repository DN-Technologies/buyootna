import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

interface StatCardProps {
  label: string;
  value: string;
  icon: number;
  iconSize?: number;
  tint: string;
  valueColor?: string;
  testID?: string;
}

// One of the 2x2 cards: the icon in a tinted circle, then the label and
// its number on one line (Figma «Component 62»)
export default function StatCard({
  label,
  value,
  icon,
  iconSize = 20,
  tint,
  valueColor = '#111111',
  testID,
}: StatCardProps) {
  return (
    <View
      testID={testID}
      className="flex-1 gap-3 rounded-md border border-[#ECECEC] bg-white px-[14px] py-4"
    >
      <View
        className="h-8 w-8 items-center justify-center rounded-full"
        style={{ backgroundColor: tint }}
      >
        <Image
          source={icon}
          style={{ width: iconSize, height: iconSize }}
          contentFit="contain"
        />
      </View>
      {/* Under RTL the label sits on the right, the number on the left */}
      <View className="flex-row items-center gap-[14px]">
        <Text
                style={TEXT_DIR}
          className="flex-1 font-cairo-medium text-[13px] text-[#6B6A6A]"
          numberOfLines={1}
        >
          {label}
        </Text>
        <Text
          className="font-cairo-semibold text-[15px]"
          style={{ ...TEXT_DIR, color: valueColor }}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}
