import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';

import type { PackageHistoryItem } from '@/shared/api/plans.service';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { PackageHistoryRow } from './PackageHistoryRow';

interface AdHistorySectionProps {
  items: PackageHistoryItem[];
}

/** «سجل الاعلانات» with «عرض الكل» (Figma 10634:93422). */
export function AdHistorySection({ items }: AdHistorySectionProps) {
  const router = useRouter();

  return (
    <View className="w-full gap-[10px]">
      {/* Forced RTL: the title on the right, «عرض الكل» on the left */}
      <View className="w-full flex-row items-center gap-2">
        <Text
          className="flex-1 font-almarai-bold text-[16px] text-[#111111]"
          style={{ lineHeight: 22.4, ...TEXT_DIR }}
        >
          {t('more.balance.adHistory')}
        </Text>
        <TouchableOpacity
          testID="account-balance-see-all"
          activeOpacity={0.7}
          onPress={() => router.push('/package-history')}
          className="h-7 items-center justify-center rounded-[24px] px-2"
        >
          <Text
            className="font-cairo-semibold text-[14px] text-[#15304D]"
            style={{ lineHeight: 21, letterSpacing: 0.28 }}
          >
            {t('more.balance.viewAll')}
          </Text>
        </TouchableOpacity>
      </View>

      <View className="w-full gap-3">
        {items.map((item) => (
          <PackageHistoryRow key={item.id} item={item} />
        ))}
      </View>
    </View>
  );
}
