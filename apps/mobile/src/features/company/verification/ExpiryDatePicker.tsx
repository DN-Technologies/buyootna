import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Text, TouchableOpacity, View } from 'react-native';

interface Props {
  // Where the wheel starts: the date picked last, else today
  initial?: Date | null;
  onChange: (date: Date) => void;
  onClose: () => void;
}

/**
 * «تاريخ انتهاء» on the verification forms. QA: on iPhone the spinner never
 * closed after a date was picked, and it jumped back to today while being
 * scrolled. iOS: the wheel keeps the picked date and «تم» closes it.
 * Android: the system dialog closes itself (a cancel changes nothing).
 */
export default function ExpiryDatePicker({ initial, onChange, onClose }: Props) {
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

  return (
    <View testID="expiry-picker" className="w-full items-center">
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
        className="mt-1 h-[40px] w-full items-center justify-center rounded-[8px] bg-primary"
      >
        <Text className="font-cairo-semibold text-[14px] text-white">تم</Text>
      </TouchableOpacity>
    </View>
  );
}
