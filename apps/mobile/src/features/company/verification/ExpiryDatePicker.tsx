import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Platform, Pressable, Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';

interface Props {
  // Where the wheel starts: the date picked last, else today
  initial?: Date | null;
  onChange: (date: Date) => void;
  onClose: () => void;
  // The iPhone wheel's heading; «تاريخ الانتهاء» by default
  title?: string;
}

/**
 * «تاريخ انتهاء» on the verification forms. QA: on iPhone the spinner never
 * closed after a date was picked, and it jumped back to today while being
 * scrolled. iOS: the wheel keeps the picked date and «تم» closes it.
 * Android: the system dialog closes itself (a cancel changes nothing).
 */
export default function ExpiryDatePicker({ initial, onChange, onClose, title }: Props) {
  const today = new Date();
  const [date, setDate] = useState<Date>(
    initial && initial >= today ? initial : today,
  );

  if (Platform.OS !== 'ios') {
    return (
      <DateTimePicker
        value={date}
        mode="date"
        display="default"
        minimumDate={today}
        onChange={(event, picked) => {
          onClose();
          if (event.type === 'set' && picked) onChange(picked);
        }}
      />
    );
  }

  // iOS: the wheel opens in its own window over the screen, so the form
  // around it never grows (QA: inline, it stretched the verification
  // sheet up under the status bar). A tap outside closes it.
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable
        testID="expiry-picker-backdrop"
        accessibilityLabel={t('common.close')}
        onPress={onClose}
        className="flex-1 justify-end bg-black/40"
      >
        <View
          testID="expiry-picker"
          onStartShouldSetResponder={() => true}
          className="w-full items-center rounded-t-[16px] bg-white px-4 pb-8 pt-3"
        >
          <Text className="mb-1 font-cairo-semibold text-[16px] text-[#111111]">
            {title ?? t('companyApp.verify.expiry')}
          </Text>
          <DateTimePicker
            value={date}
            mode="date"
            display="spinner"
            minimumDate={today}
            onChange={(_event, picked) => {
              if (!picked) return;
              setDate(picked);
              onChange(picked);
            }}
          />
          <TouchableOpacity
            testID="expiry-picker-done"
            activeOpacity={0.8}
            onPress={() => {
              // Closing without scrolling keeps the date shown on the wheel
              onChange(date);
              onClose();
            }}
            className="mt-1 h-[44px] w-full items-center justify-center rounded-[24px] bg-primary"
          >
            <Text className="font-cairo-semibold text-[14px] text-white">{t('common.done')}</Text>
          </TouchableOpacity>
        </View>
      </Pressable>
    </Modal>
  );
}
