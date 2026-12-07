import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

/** The mark over the page and the line under it. */
export default function PageIntro({
  icon,
  text,
  color = '#15304D',
  semibold = false,
}: {
  icon: ReactNode;
  text: string;
  color?: string;
  semibold?: boolean;
}) {
  return (
    <View className="w-full items-center gap-3">
      {icon}
      <Text
        testID="verification-intro"
        className={`w-full text-center text-[14px] ${semibold ? 'font-cairo-semibold' : 'font-cairo-medium'}`}
        style={{ color, lineHeight: 21, letterSpacing: semibold ? 0.28 : -0.408 }}
      >
        {text}
      </Text>
    </View>
  );
}
