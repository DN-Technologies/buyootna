import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { CalendarClockIcon } from '@/assets/icons/more';
import FieldLabel from '@/features/company/components/invoice/FieldLabel';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import ExpiryDatePicker from '../ExpiryDatePicker';
import { formatExpiryDate } from '../format';
import { INPUT } from './styles';

/** «تاريخ انتهاء»: the text shown and the date picked. */
export default function ExpiryField({
  label = t('officeApp.profile.expiry'),
  required = false,
  value,
  date,
  placeholder = t('companyApp.verify.expiryPlaceholder'),
  onChange,
  testID = 'verification-expiry',
}: {
  label?: string;
  required?: boolean;
  value: string;
  date: Date | null;
  placeholder?: string;
  onChange: (text: string, date: Date) => void;
  testID?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View className="w-full gap-3">
      <FieldLabel text={label} required={required} />
      <TouchableOpacity
        testID={testID}
        activeOpacity={0.7}
        onPress={() => setOpen((o) => !o)}
        className={INPUT}
        style={{ borderWidth: 1 }}
      >
        <Text
          className={`flex-1 font-cairo-regular text-[14px] ${
            value ? 'text-[#111111]' : 'text-[#979797]'
          }`}
          style={TEXT_DIR}
        >
          {value || placeholder}
        </Text>
        <CalendarClockIcon size={18} color="#111111" />
      </TouchableOpacity>
      {open ? (
        <ExpiryDatePicker
          initial={date}
          onChange={(picked) => onChange(formatExpiryDate(picked), picked)}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </View>
  );
}
