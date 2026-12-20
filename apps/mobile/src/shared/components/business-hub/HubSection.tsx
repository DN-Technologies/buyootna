import type { ReactNode } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { HUB_TEXT } from './strings';

export const NAVY = '#15304D';

/** One of the panel's parts: its heading, then what it holds. */
export function HubSection({
  testID,
  title,
  children,
}: {
  testID: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <View testID={testID} className="px-[16px] pt-[12px]">
      <Text
        accessibilityRole="header"
        className="text-left font-cairo-bold text-[13px] leading-[22px] text-[#6B6A6A]"
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Loading: a spinner, never zeros. */
export function HubLoading({ testID }: { testID: string }) {
  return (
    <View
      testID={testID}
      accessibilityLabel={HUB_TEXT.loading}
      className="items-center justify-center py-[14px]"
    >
      <ActivityIndicator color={NAVY} />
    </View>
  );
}

/** Failed: says so, with a way to try again. */
export function HubError({
  testID,
  onRetry,
}: {
  testID: string;
  onRetry: () => void;
}) {
  return (
    <View testID={testID} className="flex-row items-center justify-between py-[4px]">
      <Text className="flex-1 text-left font-cairo text-[13px] leading-[20px] text-[#6B6A6A]">
        {HUB_TEXT.failed}
      </Text>
      <TouchableOpacity
        testID={`${testID}-retry`}
        accessibilityRole="button"
        onPress={onRetry}
        className="h-[44px] justify-center px-[8px]"
      >
        <Text className="font-cairo-semibold text-[13px] leading-[20px] text-[#15304D]">
          {HUB_TEXT.retry}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
