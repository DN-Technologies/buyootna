import { Text, TouchableOpacity } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface PhoneVerificationHintProps {
  phoneChanged: boolean;
  needsVerification: boolean;
  onVerify: () => void;
}

// Under the phone field: a new number will get a code on save; a saved
// number that isn't verified can be verified now
export default function PhoneVerificationHint({
  phoneChanged,
  needsVerification,
  onVerify,
}: PhoneVerificationHintProps) {
  if (phoneChanged) {
    return (
      <Text
        className="mt-1.5 font-cairo text-xs text-[#6B6A6A]"
        style={TEXT_DIR}
      >
        {t('forms.phone.codeOnSave')}
      </Text>
    );
  }
  if (!needsVerification) return null;
  return (
    <TouchableOpacity
      testID="verify-phone-link"
      onPress={onVerify}
      className="mt-1.5 self-start"
    >
      <Text className="font-cairo-semibold text-xs text-[#15304D] underline">
        {t('forms.phone.notVerified')}
      </Text>
    </TouchableOpacity>
  );
}
