import { Text, TouchableOpacity, View } from 'react-native';

export type OfficePlanType = 'silver' | 'normal';

export interface OfficePlanQuotaSelectorProps {
  selectedPlan: OfficePlanType;
  onSelectPlan: (plan: OfficePlanType) => void;
  silverQuota: number;
  normalQuota: number;
  testID?: string;
}

function PlanCard({
  count,
  selected,
  onPress,
  testID,
}: {
  count: string;
  selected: boolean;
  onPress?: () => void;
  testID: string;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      testID={testID}
      className={`flex-1 rounded-lg bg-[#F5F7F9] p-3 ${
        selected ? 'border-2 border-[#15304D]' : ''
      }`}
    >
      <View className="py-1.5" style={{ gap: 12 }}>
        <Text
          className="font-cairo-medium text-sm text-[#111111]"
          style={{ writingDirection: 'rtl' }}
        >
          لديك
        </Text>
        <Text
          className="font-cairo-bold text-sm text-[#111111]"
          style={{ writingDirection: 'rtl' }}
        >
          {count}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

/**
 * «اختر نوع اعلانك» (Figma 4494:141833): the office's عادي and فضي ads
 * left, the chosen one outlined. With one kind only (4494:141944): «نوع
 * اعلانك» and a single card with its count.
 */
export function OfficePlanQuotaSelector({
  selectedPlan,
  onSelectPlan,
  silverQuota,
  normalQuota,
  testID = 'office-plan-quota-selector',
}: OfficePlanQuotaSelectorProps) {
  const onlyNormal = silverQuota === 0;

  return (
    <View className="w-full" style={{ gap: 12 }} testID={testID}>
      <Text
        className="font-cairo-medium text-sm text-[#111111]"
        style={{ writingDirection: 'rtl' }}
      >
        {onlyNormal ? 'نوع اعلانك' : 'اختر نوع اعلانك'}
      </Text>

      {onlyNormal ? (
        <View className="w-full flex-row">
          <PlanCard
            count={String(normalQuota)}
            selected={false}
            testID="plan-quota-normal"
          />
        </View>
      ) : (
        // RTL: عادي first (right), فضي after it (left)
        <View className="w-full flex-row" style={{ gap: 8 }}>
          <PlanCard
            count={`${normalQuota} عادي`}
            selected={selectedPlan === 'normal'}
            onPress={() => onSelectPlan('normal')}
            testID="plan-quota-normal"
          />
          <PlanCard
            count={`${silverQuota} فضي`}
            selected={selectedPlan === 'silver'}
            onPress={() => onSelectPlan('silver')}
            testID="plan-quota-silver"
          />
        </View>
      )}
    </View>
  );
}

export default OfficePlanQuotaSelector;
