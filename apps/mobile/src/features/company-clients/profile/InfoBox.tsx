import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

/** A row of the details boxes: the label on the right, the value on the left. */
export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between gap-2.5">
      <Text
        style={TEXT_DIR}
        className="font-cairo-semibold text-[13px] text-[#6B6A6A]"
      >
        {label}
      </Text>
      {typeof children === 'string' ? (
        <Text
          style={TEXT_DIR}
          className="shrink font-cairo-medium text-[14px] text-[#111111]"
          numberOfLines={1}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

export function InfoBox({ children }: { children: ReactNode }) {
  return <View className="gap-5 rounded-md bg-[#F9FAFE] p-3">{children}</View>;
}
