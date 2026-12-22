import { Text, TextInput, View } from 'react-native';

import { t } from '@/shared/i18n';
import { INPUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';

import type { AddressDetails } from './types';

interface AddressDetailsFormProps {
  addressLine: string;
  onChangeAddressLine: (text: string) => void;
  details: AddressDetails;
  onChangeField: (key: keyof AddressDetails, value: string) => void;
}

const inputClass =
  'h-10 rounded-xl border border-gray-200 bg-white px-3 font-cairo text-[13px] text-[#111111]';

function Field({
  label,
  value,
  onChange,
  placeholder,
  numeric = false,
  testID,
}: {
  label: string;
  value?: string;
  onChange: (text: string) => void;
  placeholder: string;
  numeric?: boolean;
  testID: string;
}) {
  return (
    <View className="flex-1 gap-1">
      <Text
        className="font-cairo-medium text-[11px] text-[#6B6A6A]"
        style={TEXT_DIR}
      >
        {label}
      </Text>
      <TextInput
        testID={testID}
        value={value ?? ''}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor="#979797"
        keyboardType={numeric ? 'number-pad' : 'default'}
        className={inputClass}
        style={INPUT_DIR}
      />
    </View>
  );
}

// تفاصيل العنوان: an editable address line, then القطعة / الشارع /
// الجادة / المنزل and a landmark -- all optional
export function AddressDetailsForm({
  addressLine,
  onChangeAddressLine,
  details,
  onChangeField,
}: AddressDetailsFormProps) {
  return (
    <View className="mb-3 gap-2.5">
      <Field
        testID="address-line-input"
        label={t('sharedUi.map.address')}
        value={addressLine}
        onChange={onChangeAddressLine}
        placeholder={t('sharedUi.map.addressPlaceholder')}
      />
      <View className="flex-row gap-2">
        <Field
          testID="address-block-input"
          label={t('sharedUi.map.block')}
          value={details.block}
          onChange={(v) => onChangeField('block', v)}
          placeholder={t('sharedUi.map.blockPlaceholder')}
          numeric
        />
        <Field
          testID="address-street-input"
          label={t('sharedUi.map.street')}
          value={details.street}
          onChange={(v) => onChangeField('street', v)}
          placeholder={t('sharedUi.map.streetPlaceholder')}
        />
      </View>
      <View className="flex-row gap-2">
        <Field
          testID="address-avenue-input"
          label={t('sharedUi.map.avenue')}
          value={details.avenue}
          onChange={(v) => onChangeField('avenue', v)}
          placeholder={t('sharedUi.map.avenuePlaceholder')}
          numeric
        />
        <Field
          testID="address-building-input"
          label={t('sharedUi.map.building')}
          value={details.building}
          onChange={(v) => onChangeField('building', v)}
          placeholder={t('sharedUi.map.buildingPlaceholder')}
        />
      </View>
      <Field
        testID="address-landmark-input"
        label={t('sharedUi.map.landmark')}
        value={details.landmark}
        onChange={(v) => onChangeField('landmark', v)}
        placeholder={t('sharedUi.map.landmarkPlaceholder')}
      />
    </View>
  );
}
