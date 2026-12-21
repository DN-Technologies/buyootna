import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useMemo, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';

import {
  clock,
  dayLabel,
  minutesOn,
  partsOf,
  scheduleDays,
  toPublishAt,
  whenLabel,
} from './schedule';
import { SCHEDULE_TEXT } from './strings';
import { TEXT_DIR } from '@/shared/utils/rtlText';

const NAVY = '#15304D';
const GOLD = '#C5A36D';

interface Props {
  // The time chosen before (ISO), or null
  value: string | null;
  onChange: (publishAt: string) => void;
  // «النشر الآن بدلاً من ذلك»: only where a time can be taken off (composer)
  onClear?: () => void;
  // Saving the change (studio): the button waits
  saving?: boolean;
  confirmLabel?: (when: string) => string;
  testID?: string;
  // Clock, for tests
  now?: () => number;
}

function Chip({
  testID,
  label,
  on,
  onPress,
}: {
  testID: string;
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      className="h-10 items-center justify-center rounded-full border px-4"
      style={{ borderColor: on ? GOLD : '#ECECEC', backgroundColor: on ? '#F3E7D2' : '#FFFFFF' }}
    >
      <Text className="font-cairo-semibold text-[13px]" style={{ color: NAVY }}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function Label({ children }: { children: string }) {
  return (
    <Text
      className="text-left font-cairo-semibold text-[14px] text-[#111111]"
      style={TEXT_DIR}
    >
      {children}
    </Text>
  );
}

/**
 * Business Stories F3 «جدولة»: a day (today to 30 days ahead), an hour and
 * a minute, all in Kuwait time, at least 5 minutes from now. Opens on the
 * time chosen before; the server checks the same limits.
 */
const ScheduleSheet = forwardRef<BottomSheetModal, Props>(
  ({ value, onChange, onClear, saving, confirmLabel, testID = 'schedule-sheet', now = Date.now }, ref) => {
    const [opened, setOpened] = useState(now);
    const days = useMemo(() => scheduleDays(opened), [opened]);
    const start = value ? partsOf(value) : null;
    const [day, setDay] = useState<string | null>(start?.date ?? days[0]?.date ?? null);
    const [minute, setMinute] = useState<number | null>(start?.minute ?? null);

    const current = days.find((d) => d.date === day) ?? null;
    const minutes = current ? minutesOn(current.date, opened) : [];
    const hours = [...new Set(minutes.map((m) => Math.floor(m / 60)))];
    const hour = minute !== null && minutes.includes(minute) ? Math.floor(minute / 60) : null;
    const picked = current && minute !== null && minutes.includes(minute) ? minute : null;
    const publishAt = current && picked !== null ? toPublishAt(current.date, picked) : null;
    const when = publishAt ? whenLabel(publishAt, opened) : null;

    const close = () => {
      if (ref && 'current' in ref) ref.current?.dismiss();
    };
    const reset = () => {
      const t = now();
      setOpened(t);
      const parts = value ? partsOf(value) : null;
      setDay(parts?.date ?? scheduleDays(t)[0]?.date ?? null);
      setMinute(parts?.minute ?? null);
    };

    return (
      <ClientSheet ref={ref} testID={testID} title={SCHEDULE_TEXT.sheetTitle} onDismiss={reset}>
        <View className="gap-3 pt-2">
          <Label>{SCHEDULE_TEXT.pickDay}</Label>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {days.map((d) => (
              <Chip
                key={d.date}
                testID={`schedule-day-${d.date}`}
                label={dayLabel(d, opened)}
                on={d.date === current?.date}
                onPress={() => setDay(d.date)}
              />
            ))}
          </ScrollView>

          {current && (
            <>
              <Label>{`${SCHEDULE_TEXT.pickHour} (${SCHEDULE_TEXT.kuwaitTime})`}</Label>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {hours.map((h) => (
                  <Chip
                    key={h}
                    testID={`schedule-hour-${h}`}
                    label={clock(h * 60)}
                    on={h === hour}
                    onPress={() => {
                      // Same minute in the new hour when it's allowed, else the first
                      const keep = minute === null ? 0 : minute % 60;
                      const next = minutes.includes(h * 60 + keep)
                        ? h * 60 + keep
                        : (minutes.find((m) => Math.floor(m / 60) === h) ?? null);
                      setMinute(next);
                    }}
                  />
                ))}
              </ScrollView>
            </>
          )}

          {hour !== null && (
            <>
              <Label>{SCHEDULE_TEXT.pickMinute}</Label>
              <View className="flex-row flex-wrap gap-2">
                {minutes
                  .filter((m) => Math.floor(m / 60) === hour)
                  .map((m) => (
                    <Chip
                      key={m}
                      testID={`schedule-minute-${m % 60}`}
                      label={clock(m)}
                      on={m === picked}
                      onPress={() => setMinute(m)}
                    />
                  ))}
              </View>
            </>
          )}

          <Text
            className="text-left font-cairo text-[12px] text-[#6B6A6A]"
            style={TEXT_DIR}
          >
            {SCHEDULE_TEXT.hint}
          </Text>
          <View className="flex-row">
            <SheetButton
              testID="schedule-confirm"
              label={when ? (confirmLabel ?? SCHEDULE_TEXT.confirm)(when) : SCHEDULE_TEXT.sheetTitle}
              disabled={!publishAt}
              loading={saving}
              onPress={() => {
                if (!publishAt) return;
                onChange(publishAt);
                if (!saving) close();
              }}
            />
          </View>
          {onClear && value && (
            <TouchableOpacity
              testID="schedule-clear"
              accessibilityRole="button"
              className="items-center py-2"
              onPress={() => {
                onClear();
                close();
              }}
            >
              <Text className="font-cairo-semibold text-[14px]" style={{ color: NAVY }}>
                {SCHEDULE_TEXT.remove}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ClientSheet>
    );
  },
);

ScheduleSheet.displayName = 'ScheduleSheet';

export default ScheduleSheet;
