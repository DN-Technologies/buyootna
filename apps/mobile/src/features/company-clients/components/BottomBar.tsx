import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// The floating white pill the screens' main buttons sit in (Figma «actions»)
export default function BottomBar({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      className="absolute left-0 right-0 items-center px-4"
      style={{ bottom: Math.max(bottom, 12) }}
    >
      <View className="w-full flex-row gap-2.5 rounded-[44px] border-[1.4px] border-[#ECECEC] bg-white p-3">
        {children}
      </View>
    </View>
  );
}
