import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

/**
 * The mark over the page and the line under it. No letter spacing: on iOS
 * any spacing breaks Arabic letters apart, and a centred paragraph wraps
 * right-to-left only when told so (QA: the lines overlapped and the words
 * came apart).
 */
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
        style={{ color, lineHeight: 22, ...TEXT_DIR }}
      >
        {text}
      </Text>
    </View>
  );
}
