import { Text, TextInput, View } from 'react-native';

import FieldLabel from '@/features/company/components/invoice/FieldLabel';
import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { INPUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';

import { LICENSE_NUMBER_MAX, licenseNumberInput } from '../format';
import { INPUT } from './styles';

/** «رقم الرخصة»: 5 to 10 digits, the error under it once left or sent. */
export default function LicenseNumberField({
  label = t('auth.business.licenseNumber'),
  required = true,
  value,
  onChange,
  onBlur,
  error,
  testID = 'verification-license-number',
}: {
  label?: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string | null;
  testID?: string;
}) {
  return (
    <View className="w-full gap-3">
      <FieldLabel text={label} required={required} />
      <View className={INPUT} style={{ borderWidth: 1 }}>
        <TextInput
          testID={testID}
          value={value}
          onChangeText={(text) => onChange(licenseNumberInput(latinDigits(text)))}
          onBlur={onBlur}
          maxLength={LICENSE_NUMBER_MAX}
          placeholder="6743963845"
          placeholderTextColor="#979797"
          keyboardType="number-pad"
          className="flex-1 font-cairo-regular text-[14px] text-[#111111]"
          // Inputs aren't mirrored by React Native (rtlText.ts)
          style={INPUT_DIR}
        />
      </View>
      {error ? (
        <Text
          testID={`${testID}-error`}
          className="w-full font-cairo-medium text-[12px] text-[#D12121]"
          style={TEXT_DIR}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
