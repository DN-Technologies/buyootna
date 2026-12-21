import { View } from 'react-native';

import { t } from '@/shared/i18n';

import type { RepublishPlanType } from './republishCredits';
import RepublishPlanOption from './RepublishPlanOption';

interface RepublishPlanPickerProps {
  featuredCount: number;
  regularCount: number;
  selected: RepublishPlanType;
  onSelect: (planType: RepublishPlanType) => void;
}

// Shown when the user has both kinds of credit
export default function RepublishPlanPicker({
  featuredCount,
  regularCount,
  selected,
  onSelect,
}: RepublishPlanPickerProps) {
  return (
    <View className="w-full flex-row gap-2">
      <RepublishPlanOption
        planType="REGULAR"
        title={t('activity.republish.regular')}
        balanceLabel={t('activity.republish.balanceRegular', { count: regularCount })}
        isSelected={selected === 'REGULAR'}
        onPress={onSelect}
      />
      <RepublishPlanOption
        planType="FEATURED"
        title={t('activity.republish.featured')}
        balanceLabel={t('activity.republish.balanceFeatured', { count: featuredCount })}
        isSelected={selected === 'FEATURED'}
        onPress={onSelect}
      />
    </View>
  );
}
