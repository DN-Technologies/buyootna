import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import type { PackageHistoryItem } from '@/shared/api/plans.service';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { formatPackageDates } from './format';

// The status dot as exported (6x9, the circle in its lower part)
const DOT_ACTIVE = require('@/assets/icons/account-balance/dot-active.svg');
const DOT_EXPIRED = require('@/assets/icons/account-balance/dot-expired.svg');

interface PackageHistoryRowProps {
  item: PackageHistoryItem;
}

/**
 * One bundle in «سجل الاعلانات» (Figma 10634:93427). Forced RTL: the dot,
 * name and dates on the right, the ID on the left, both on the bottom line.
 */
export function PackageHistoryRow({ item }: PackageHistoryRowProps) {
  const active = item.status === 'ACTIVE';
  return (
    <View
      testID={`package-history-${item.id}`}
      className="w-full justify-center rounded-[8px] bg-white p-4"
    >
      <View className="w-full flex-row items-end gap-3">
        <View className="flex-1 flex-row items-start gap-[10px]">
          <Image
            testID={active ? 'package-dot-active' : 'package-dot-expired'}
            source={active ? DOT_ACTIVE : DOT_EXPIRED}
            style={{ width: 6, height: 9 }}
            contentFit="contain"
          />
          <View className="flex-1 items-start justify-center gap-[10px]">
            <Text
              className="font-cairo-semibold text-[14px] text-[#111111]"
              style={{ lineHeight: 21, letterSpacing: 0.28, ...TEXT_DIR }}
            >
              {item.planName}
            </Text>
            <Text
              className="font-cairo-medium text-[12px] text-[#6B6A6A]"
              style={{ lineHeight: 14.4, ...TEXT_DIR }}
            >
              {formatPackageDates(item)}
            </Text>
          </View>
        </View>
        <Text
          className="pb-px font-cairo text-[12px] text-[#6B6A6A]"
          style={{ lineHeight: 14.4 }}
        >
          {item.displayId}
        </Text>
      </View>
    </View>
  );
}
