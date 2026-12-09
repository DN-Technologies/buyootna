import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import type { WalletBalanceCounts } from '@/shared/api/plans.service';
import { SafeLinearGradient } from '@/shared/components/ui/SafeLinearGradient';

// «اعلان عادي» and «اعلان مميز» (Figma 10634:93463). Two tiers are sold:
// عادي and ذهبي. Silver is retired -- credits someone still holds count as
// مميز (see countOf), so no balance disappears.
const RTL = { writingDirection: 'rtl' } as const;

interface BalanceSummaryCardsProps {
  counts: WalletBalanceCounts;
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
        style={{ lineHeight: 21, letterSpacing: -0.408, ...RTL }}
      >
        {label}
      </Text>
      <Text
        className="font-cairo-bold text-[20px] text-[#111111]"
        style={{ lineHeight: 26, ...RTL }}
      >
        {count}
      </Text>
    </View>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <View className="flex-1">{children}</View>;
}

export function BalanceSummaryCards({ counts }: BalanceSummaryCardsProps) {
  // Forced RTL: the first card (عادي) sits on the right
  return (
    <View className="w-full flex-row items-center gap-2">
      <Card>
        <View className="justify-center rounded-[8px] bg-[#E2EBF6] p-[10px]">
          <CardContent label="اعلان عادي" count={countOf(counts, 'regular')} />
        </View>
      </Card>
      <Card>
        <SafeLinearGradient
          colors={['#FF8D28', '#FACC15']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ borderRadius: 8, padding: 10, justifyContent: 'center' }}
        >
          <CardContent label="اعلان مميز" count={countOf(counts, 'gold')} />
        </SafeLinearGradient>
      </Card>
    </View>
  );
}
