import { View } from 'react-native';

import { t } from '@/shared/i18n';

import type { AlertPropertiesState } from './constants';
import LabeledNumberInput from './LabeledNumberInput';
import type { AlertPropertiesChange } from './types';

export interface PriceAreaFieldsProps {
  value: AlertPropertiesState;
  onChange: AlertPropertiesChange;
}

// Sale: السعر + المساحة. Rent: قيمة الايجار + المساحة.
export default function PriceAreaFields({ value, onChange }: PriceAreaFieldsProps) {
  const isRent = value.operationType === 'rent';

  return (
    <View className="mb-6 w-full flex-row gap-3">
      <LabeledNumberInput
        label={isRent ? t('sharedUi.alert.rentValue') : t('bstories.details.topics.price')}
        optional
        placeholder={t('discover.filter.pricePlaceholder')}
        value={isRent ? value.rentValue : value.price}
        onChangeText={(text) => onChange(isRent ? 'rentValue' : 'price', text)}
      />
      <LabeledNumberInput
        label={t('bstories.matching.criterionLabel.areaSize')}
        optional
        placeholder={t('sharedUi.listing.areaPlaceholder')}
        value={value.areaSize}
        onChangeText={(text) => onChange('areaSize', text)}
      />
    </View>
  );
}
