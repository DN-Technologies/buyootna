import { View } from 'react-native';

import StepperInput from '@/shared/components/filters/StepperInput';
import { t } from '@/shared/i18n';
import type { CategoryFields } from '@/shared/utils/data/propertyCategories';

interface PropertyStepperRowProps {
  // Which counts the picked category has (getCategoryFields)
  fields: CategoryFields;
  floors: number;
  onChangeFloors: (value: number) => void;
  baths: number;
  onChangeBaths: (value: number) => void;
  rooms: number;
  onChangeRooms: (value: number) => void;
}

/** عدد الغرف / الحمامات / الادوار, each only if the category has it. */
export default function PropertyStepperRow({
  fields,
  floors,
  onChangeFloors,
  baths,
  onChangeBaths,
  rooms,
  onChangeRooms,
}: PropertyStepperRowProps) {
  // Land and farms: no row at all
  if (!fields.rooms && !fields.baths && !fields.floors) return null;

  return (
    <View testID="stepper-row" className="w-full flex-row" style={{ gap: 8 }}>
      {fields.rooms && (
        <StepperInput
          title={t('bstories.segments.fieldLabel.rooms')}
          value={rooms}
          onChange={onChangeRooms}
          min={0}
          max={20}
          size="lg"
        />
      )}
      {fields.baths && (
        <StepperInput
          title={t('sharedUi.listing.baths')}
          value={baths}
          onChange={onChangeBaths}
          min={0}
          max={20}
          size="lg"
        />
      )}
      {fields.floors && (
        <StepperInput
          title={t('sharedUi.listing.floors')}
          value={floors}
          onChange={onChangeFloors}
          min={0}
          max={20}
          size="lg"
        />
      )}
    </View>
  );
}
