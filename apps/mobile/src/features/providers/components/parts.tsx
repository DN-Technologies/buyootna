import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Text, TouchableOpacity, View } from 'react-native';

import { SafeImage as Image } from '@/shared/components/ui/SafeImage';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { type PickedImage, pickPhoto, takePhoto } from '@/shared/utils/pickImage';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { formatDate } from '../steps';

// The app's colours: navy buttons, gold accents
export const NAVY = '#15304D';
export const GOLD = '#C5A36D';
const RTL = TEXT_DIR;

export function Label({ text, required = false }: { text: string; required?: boolean }) {
  return (
    <Text
      className="mb-3 font-cairo-medium text-[14px] leading-[21px] text-[#111111]"
      style={RTL}
    >
      {text}
      {required && <Text style={{ color: '#D12121' }}>*</Text>}
    </Text>
  );
}

export function Hint({ text }: { text: string }) {
  return (
    <Text
      className="mb-3 font-cairo-medium text-[12px] leading-[18px] text-[#6B6A6A]"
      style={RTL}
    >
      {text}
    </Text>
  );
}

export function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Text
      className="mt-1.5 font-cairo-medium text-xs text-red-500"
      style={{ textAlign: 'left', ...RTL }}
    >
      {message}
    </Text>
  );
}

/** A choice that can be on or off: a trade, a service, an area. */
export function Chip({
  label,
  selected,
  onPress,
  testID,
  tone = 'navy',
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
  tone?: 'navy' | 'gold';
}) {
  const on = tone === 'gold' ? GOLD : NAVY;
  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      activeOpacity={0.8}
      onPress={onPress}
      className="flex-row items-center rounded-full border px-4 py-2"
      style={{
        gap: 6,
        borderColor: selected ? on : '#ECECEC',
        backgroundColor: selected ? on : '#FFFFFF',
      }}
    >
      {selected && <Feather name="check" size={14} color="#FFFFFF" />}
      <Text
        className="font-cairo-medium text-[13px] leading-[20px]"
        style={{ color: selected ? '#FFFFFF' : '#111111', ...RTL }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <View className="flex-row flex-wrap" style={{ gap: 8 }}>
      {children}
    </View>
  );
}

/** A checkbox line: «أقر بأن…». */
export function CheckRow({
  label,
  checked,
  onPress,
  testID,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      activeOpacity={0.8}
      onPress={onPress}
      className="flex-row items-start"
      style={{ gap: 8 }}
    >
      <View
        className="mt-0.5 h-5 w-5 items-center justify-center rounded border"
        style={{
          borderColor: checked ? NAVY : '#D7D7D7',
          backgroundColor: checked ? NAVY : '#FFFFFF',
        }}
      >
        {checked && <Feather name="check" size={14} color="#FFFFFF" />}
      </View>
      <Text
        className="flex-1 font-cairo-medium text-[13px] leading-[20px] text-[#111111]"
        style={RTL}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/** A date chosen with the system picker: «تاريخ الميلاد», «تاريخ الانتهاء». */
export function DateField({
  label,
  value,
  onChange,
  placeholder,
  error,
  minimumDate,
  maximumDate,
  testID,
}: {
  label: string;
  value: Date | null;
  onChange: (date: Date) => void;
  placeholder: string;
  error?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  testID?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View className="mb-5 w-full">
      <Label text={label} required />
      <TouchableOpacity
        testID={testID}
        activeOpacity={0.8}
        onPress={() => setOpen((o) => !o)}
        className="h-[46px] w-full flex-row items-center rounded-lg border bg-white px-3"
        style={{ borderColor: error ? '#EF4444' : '#ECECEC' }}
      >
        <Text
          className="flex-1 font-cairo text-[14px]"
          style={{ color: value ? '#111111' : '#979797', textAlign: 'left', ...RTL }}
        >
          {value ? formatDate(value) : placeholder}
        </Text>
        <Feather name="calendar" size={18} color="#6B6A6A" />
      </TouchableOpacity>
      {open && (
        <DateTimePicker
          value={value ?? maximumDate ?? minimumDate ?? new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={(event, date) => {
            // Android's dialog closes itself; iOS's spinner stays to adjust
            if (Platform.OS !== 'ios') setOpen(false);
            if (event.type !== 'dismissed' && date) onChange(date);
          }}
        />
      )}
      <ErrorText message={error} />
    </View>
  );
}

/** The camera or the photo library, as a choice. */
export function choosePhoto(
  onPicked: (image: PickedImage) => void,
  options: { name: string; front?: boolean } = { name: 'photo.jpg' },
) {
  const run = async (from: 'camera' | 'library') => {
    const picked =
      from === 'camera'
        ? await takePhoto(options.name, { front: options.front })
        : await pickPhoto(options.name);
    if (picked) onPicked(picked);
  };
  showAlert(t('providers.addPhoto'), undefined, [
    { text: t('chat.camera.photo'), onPress: () => void run('camera') },
    { text: t('providers.pickGallery'), onPress: () => void run('library') },
    { text: t('common.cancel'), style: 'cancel' },
  ]);
}

/** One photo to add: a civil ID's side, the selfie. */
export function PhotoSlot({
  label,
  image,
  saved = false,
  onPress,
  error,
  icon = 'credit-card',
  testID,
}: {
  label: string;
  image: PickedImage | null;
  // Already with the server (its photos are never sent back)
  saved?: boolean;
  onPress: () => void;
  error?: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
  testID?: string;
}) {
  const done = !!image || saved;
  return (
    <View className="flex-1">
      <TouchableOpacity
        testID={testID}
        activeOpacity={0.8}
        onPress={onPress}
        className="h-[110px] w-full items-center justify-center overflow-hidden rounded-lg border border-dashed bg-white"
        style={{ borderColor: error ? '#EF4444' : done ? '#22C55E' : '#D7D7D7' }}
      >
        {image ? (
          <Image source={{ uri: image.uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        ) : (
          <View className="items-center" style={{ gap: 6 }}>
            <View className="size-10 items-center justify-center rounded-full bg-[#F5F7F9]">
              <Feather name={saved ? 'check' : icon} size={20} color={saved ? '#22C55E' : NAVY} />
            </View>
            <Text className="font-cairo-medium text-[12px] text-[#6B6A6A]">
              {saved ? t('providers.uploaded') : t('providers.tapToAdd')}
            </Text>
          </View>
        )}
      </TouchableOpacity>
      <Text
        className="mt-1.5 text-center font-cairo-medium text-[12px] leading-[18px] text-[#111111]"
        style={RTL}
      >
        {label}
      </Text>
      <ErrorText message={error} />
    </View>
  );
}

/** «خطوة 7/2» over a bar, as the company sign-up (CompanySignupProgress). */
export function ProviderProgress({ step, total }: { step: number; total: number }) {
  return (
    <View className="mb-3 w-full" style={{ gap: 5 }}>
      <Text
        testID="provider-signup-progress"
        className="font-cairo-semibold text-[12px] leading-[14px] text-[#6B6A6A]"
        style={RTL}
      >
        {t('companyApp.invoice.stepOf', { step, total })}
      </Text>
      <View className="h-1 w-full flex-row overflow-hidden rounded bg-[#D7D7D7]">
        <View
          className="h-full rounded bg-[#00A447]"
          style={{ width: `${(step / total) * 100}%` }}
        />
      </View>
    </View>
  );
}
