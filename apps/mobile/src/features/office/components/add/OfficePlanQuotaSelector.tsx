import { View } from 'react-native';

import AdLevelSelector from '@/shared/components/add-listing/AdLevelSelector';

export type OfficePlanType = 'featured' | 'normal';

export interface OfficePlanQuotaSelectorProps {
  selectedPlan: OfficePlanType;
  onSelectPlan: (plan: OfficePlanType) => void;
  featuredQuota: number;
  normalQuota: number;
  testID?: string;
}

/**
 * «اختر نوع اعلانك» for an office: the same cards as a company's and an
 * individual's — «إعلان عادي» and «إعلان مميز» with what's left of each,
 * the chosen one outlined; a kind with none left is greyed out (QA: the
 * office's card said only «لديك 1», not which kind of ad it was).
 */
export function OfficePlanQuotaSelector({
  selectedPlan,
  onSelectPlan,
  featuredQuota,
  normalQuota,
  testID = 'office-plan-quota-selector',
}: OfficePlanQuotaSelectorProps) {
  return (
    <View className="w-full" testID={testID}>
      <AdLevelSelector
        value={selectedPlan === 'featured' ? 'premium' : 'normal'}
        onChange={(level) => onSelectPlan(level === 'premium' ? 'featured' : 'normal')}
        normalCount={normalQuota}
        featuredCount={featuredQuota}
        normalDisabled={normalQuota === 0}
        featuredDisabled={featuredQuota === 0}
      />
    </View>
  );
}

export default OfficePlanQuotaSelector;
