import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { SheetButton } from '@/features/company-clients/components/ClientSheet';
import type { ViewingWindow } from '@/shared/api/viewings.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { clock, SLOT_LENGTHS, VIEWINGS_TEXT, WEEKDAYS } from './strings';
import { useViewingHours } from './useViewings';

const NAVY = '#15304D';
const GOLD = '#C5A36D';
const STEP = 30;
// A new day starts at 16:00–20:00
const DEFAULT_DAY = { startMinute: 16 * 60, endMinute: 20 * 60 };

type Day = { on: boolean; startMinute: number; endMinute: number };

/** −/+ around a time, in 30-minute steps. */
function Stepper({
  testID,
  label,
  minute,
  min,
  max,
  onChange,
}: {
  testID: string;
  label: string;
  minute: number;
  min: number;
  max: number;
  onChange: (minute: number) => void;
}) {
  const button = (dir: -1 | 1) => {
    const next = minute + dir * STEP;
    const off = next < min || next > max;
    return (
      <TouchableOpacity
        testID={`${testID}-${dir > 0 ? 'plus' : 'minus'}`}
        disabled={off}
        onPress={() => onChange(next)}
        hitSlop={6}
        className="size-8 items-center justify-center rounded-full bg-[#F1F5F9]"
        style={{ opacity: off ? 0.4 : 1 }}
      >
        <Feather name={dir > 0 ? 'plus' : 'minus'} size={16} color={NAVY} />
      </TouchableOpacity>
    );
  };
  return (
    <View className="flex-row items-center gap-2">
      <Text className="font-cairo text-[13px] text-[#6B6A6A]">{label}</Text>
      {button(-1)}
      <Text testID={testID} className="w-[52px] text-center font-cairo-bold text-[15px]" style={{ color: NAVY }}>
        {clock(minute)}
      </Text>
      {button(1)}
    </View>
  );
}

const toDays = (windows: ViewingWindow[]): Day[] =>
  WEEKDAYS.map((_, weekday) => {
    const w = windows.find((x) => x.weekday === weekday);
    return w
      ? { on: true, startMinute: w.startMinute, endMinute: w.endMinute }
      : { on: false, ...DEFAULT_DAY };
  });

/**
 * Business Stories B3 «أوقات المعاينة»: the company's or office's weekly
 * viewing hours (Kuwait time, one window a day) and how long a viewing
 * takes. Customers book a free slot from them; days off take no bookings.
 */
export default function ViewingHoursScreen() {
  const router = useRouter();
  const { hours, save } = useViewingHours();
  const [days, setDays] = useState<Day[] | null>(null);
  const [slotMinutes, setSlotMinutes] = useState(30);
  useEffect(() => {
    if (hours.data && !days) {
      setDays(toDays(hours.data.windows));
      setSlotMinutes(hours.data.slotMinutes);
    }
  }, [hours.data, days]);

  const set = (weekday: number, patch: Partial<Day>) =>
    setDays((all) => all && all.map((d, i) => (i === weekday ? { ...d, ...patch } : d)));

  const submit = () => {
    if (!days) return;
    save.mutate(
      {
        slotMinutes,
        windows: days.flatMap((d, weekday) =>
          d.on ? [{ weekday, startMinute: d.startMinute, endMinute: d.endMinute }] : [],
        ),
      },
      {
        onSuccess: () => showAlert('', VIEWINGS_TEXT.saved),
        onError: () => showAlert(t('common.notice'), VIEWINGS_TEXT.saveFailed),
      },
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={VIEWINGS_TEXT.hoursTitle} onBack={() => router.back()} />
      {!days ? (
        hours.isError ? (
          <View className="items-center gap-2 py-10">
            <Text className="font-cairo-semibold text-[15px] text-[#111111]">{VIEWINGS_TEXT.loadFailed}</Text>
            <TouchableOpacity onPress={() => void hours.refetch()}>
              <Text className="font-cairo-semibold text-[14px] text-[#15304D]">{VIEWINGS_TEXT.retry}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ActivityIndicator className="py-10" color={NAVY} />
        )
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
          <Text className="text-left font-cairo text-[13px] text-[#6B6A6A]" style={TEXT_DIR}>
            {VIEWINGS_TEXT.hoursHint}
          </Text>
          <Text className="text-left font-cairo-semibold text-[14px] text-[#111111]" style={TEXT_DIR}>
            {VIEWINGS_TEXT.slotLength}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {SLOT_LENGTHS.map((n) => (
              <TouchableOpacity
                key={n}
                testID={`slot-length-${n}`}
                onPress={() => setSlotMinutes(n)}
                accessibilityState={{ selected: n === slotMinutes }}
                className="h-9 items-center justify-center rounded-full border px-3"
                style={{
                  borderColor: n === slotMinutes ? GOLD : '#ECECEC',
                  backgroundColor: n === slotMinutes ? '#F3E7D2' : '#FFFFFF',
                }}
              >
                <Text className="font-cairo-semibold text-[13px]" style={{ color: NAVY }}>
                  {VIEWINGS_TEXT.minutes(n)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {days.map((d, weekday) => {
            const bad = d.on && d.endMinute <= d.startMinute;
            return (
              <View key={weekday} testID={`hours-day-${weekday}`} className="gap-2 rounded-2xl bg-white p-3">
                <View className="flex-row items-center justify-between">
                  <Text className="font-cairo-semibold text-[15px] text-[#111111]">{WEEKDAYS[weekday]}</Text>
                  <View className="flex-row items-center gap-2">
                    {!d.on && (
                      <Text className="font-cairo text-[13px] text-[#6B6A6A]">{VIEWINGS_TEXT.off}</Text>
                    )}
                    <Switch
                      testID={`hours-day-${weekday}-on`}
                      value={d.on}
                      onValueChange={(on) => set(weekday, { on })}
                      trackColor={{ true: GOLD, false: '#CBD5E1' }}
                    />
                  </View>
                </View>
                {d.on && (
                  <View className="flex-row flex-wrap items-center justify-between gap-2">
                    <Stepper
                      testID={`hours-day-${weekday}-from`}
                      label={VIEWINGS_TEXT.from}
                      minute={d.startMinute}
                      min={0}
                      max={1410}
                      onChange={(startMinute) => set(weekday, { startMinute })}
                    />
                    <Stepper
                      testID={`hours-day-${weekday}-to`}
                      label={VIEWINGS_TEXT.to}
                      minute={d.endMinute}
                      min={30}
                      max={1440}
                      onChange={(endMinute) => set(weekday, { endMinute })}
                    />
                  </View>
                )}
                {bad && (
                  <Text className="text-left font-cairo text-[12px] text-[#EF4444]" style={TEXT_DIR}>
                    {VIEWINGS_TEXT.endBeforeStart}
                  </Text>
                )}
              </View>
            );
          })}
          <View className="flex-row pt-2">
            <SheetButton
              testID="hours-save"
              label={VIEWINGS_TEXT.save}
              loading={save.isPending}
              disabled={days.some((d) => d.on && d.endMinute <= d.startMinute)}
              onPress={submit}
            />
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
