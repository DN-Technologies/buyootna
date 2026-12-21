import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import type { WalletBalanceCounts } from '@/shared/api/plans.service';
import { SafeLinearGradient } from '@/shared/components/ui/SafeLinearGradient';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

// «مجاني» / «باقة اساسية» / «باقة ذهبية» (owner's «رصيد الحساب» frames,
// 2026-12-09). Two tiers are sold: اساسية (regular) and ذهبية. Silver is
// retired -- credits someone still holds count as ذهبية (see countOf), so
// no balance disappears.
const FREE_BG = '#E6F4EA';
const BASIC_BG = '#E2EBF6';

interface BalanceSummaryCardsProps {
  counts: WalletBalanceCounts;
  freeAdsRemaining: number;
}

const countOf = (counts: WalletBalanceCounts, key: 'regular' | 'gold') =>
  key === 'gold'
    ? (counts.gold ?? 0) + (counts.silver ?? 0)
    : (counts.regular ?? 0);

/** Label at the start (right), the count at the end (left). */
function CardContent({ label, count }: { label: string; count: number }) {
  return (
    <View className="flex-row items-center gap-3 py-[6px]">
      <Text
        className="flex-1 font-cairo-medium text-[14px] text-[#111111]"
        numberOfLines={1}
        style={{ lineHeight: 21, letterSpacing: -0.408, ...TEXT_DIR }}
      >
        {label}
      </Text>
      <Text
        className="font-cairo-bold text-[20px] text-[#111111]"
        style={{ lineHeight: 26, ...TEXT_DIR }}
      >
        {count}
      </Text>
    </View>
  );
}

// Each card takes the room its content needs, and the rest is shared
function Card({ children }: { children: ReactNode }) {
  return <View style={{ flexGrow: 1 }}>{children}</View>;
}

const CARD = { borderRadius: 8, padding: 10, justifyContent: 'center' } as const;

export function BalanceSummaryCards({
  counts,
  freeAdsRemaining,
}: BalanceSummaryCardsProps) {
  // Forced RTL: «مجاني» on the right, then «باقة اساسية», «باقة ذهبية» left
  return (
    <View className="w-full flex-row items-center gap-2">
      <Card>
        <View
          testID="balance-card-free"
          style={[CARD, { backgroundColor: FREE_BG }]}
        >
          <CardContent label={t('more.balance.free')} count={freeAdsRemaining} />
        </View>
      </Card>
      <Card>
        <View
          testID="balance-card-basic"
          style={[CARD, { backgroundColor: BASIC_BG }]}
        >
          <CardContent label={t('more.balance.basic')} count={countOf(counts, 'regular')} />
        </View>
      </Card>
      <Card>
        <SafeLinearGradient
          testID="balance-card-gold"
          colors={['#FF8D28', '#FACC15']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={CARD}
        >
          <CardContent label={t('more.balance.gold')} count={countOf(counts, 'gold')} />
        </SafeLinearGradient>
      </Card>
    </View>
  );
}
