import { useRouter } from 'expo-router';
import { RefreshControl, ScrollView, Text } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import CompanyFormHeader from '@/features/company/components/CompanyFormHeader';
import {
  AccountBalanceActions,
  AccountBalanceSkeleton,
  AdHistorySection,
  BalanceSummaryCards,
  FreeAdsPromoBanner,
  useAccountBalance,
} from '@/features/individual/components/more/account-balance';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

/**
 * «رصيد الحساب» of a person or an office (owner's frames, 2026-12-09): a
 * grey page, «أعلن عن عقارك مجاناً» while free ads are left, the three
 * balances (مجاني / باقة اساسية / باقة ذهبية), the last three bundles and
 * the buttons under them.
 */
export default function AccountBalanceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    freeAdsRemaining,
    balanceCounts,
    previewHistory,
    hasHistory,
    isLoading,
    refreshing,
    onRefresh,
  } = useAccountBalance();

  return (
    <SafeAreaView
      className="flex-1 bg-[#F8F8F8]"
      edges={['top', 'left', 'right']}
    >
      <CompanyFormHeader title={t('more.menu.accountBalance')} onBack={() => router.back()} />

      {isLoading ? (
        <AccountBalanceSkeleton />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: insets.bottom + 16,
            gap: 20,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#15304D']}
            />
          }
        >
          <Text
            className="w-full text-center font-cairo text-[14px] text-[#111111]"
            style={{
              lineHeight: 21,
              letterSpacing: -0.408,
              ...TEXT_DIR,
            }}
          >
            {t('more.balance.subtitle')}
          </Text>

          {/* «أعلن عن عقارك مجاناً» while free ads are left */}
          {freeAdsRemaining > 0 && (
            <FreeAdsPromoBanner freeAdsRemaining={freeAdsRemaining} />
          )}

          <BalanceSummaryCards
            counts={balanceCounts}
            freeAdsRemaining={freeAdsRemaining}
          />

          {hasHistory && <AdHistorySection items={previewHistory} />}

          <AccountBalanceActions hasHistory={hasHistory} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
