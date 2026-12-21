import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { startNewAd } from '@/shared/navigation/newAdLauncher';

interface AccountBalanceActionsProps {
  hasHistory: boolean;
}

const LABEL = { lineHeight: 21, letterSpacing: 0.28 } as const;

/**
 * Under the content, not pinned (Figma 10634:93463): «إضافة إعلان» and a
 * gold-outlined «استعرض الباقات»; with no history only a navy
 * «استعرض الباقات» (10634:93343).
 */
export function AccountBalanceActions({ hasHistory }: AccountBalanceActionsProps) {
  const router = useRouter();

  if (!hasHistory) {
    return (
      <TouchableOpacity
        testID="account-balance-plans"
        activeOpacity={0.8}
        onPress={() => router.push('/plans')}
        className="h-12 w-full items-center justify-center rounded-[24px] bg-[#15304D] px-1"
      >
        <Text className="font-cairo-semibold text-[14px] text-white" style={LABEL}>
          {t('more.browsePlans')}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View className="w-full gap-2">
      <TouchableOpacity
        testID="account-balance-add-ad"
        activeOpacity={0.8}
        onPress={() => startNewAd()}
        className="h-11 w-full items-center justify-center rounded-[24px] border border-[#15304D] bg-[#15304D] px-5"
      >
        <Text className="font-cairo-semibold text-[14px] text-white" style={LABEL}>
          {t('more.balance.addAd')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        testID="account-balance-plans"
        activeOpacity={0.8}
        onPress={() => router.push('/plans')}
        className="h-11 w-full items-center justify-center rounded-[24px] border border-[#C5A36D] px-5"
      >
        <Text
          className="font-cairo-semibold text-[14px] text-[#C5A36D]"
          style={LABEL}
        >
          {t('more.browsePlans')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
