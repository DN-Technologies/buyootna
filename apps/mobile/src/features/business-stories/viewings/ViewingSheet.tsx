import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';

import { dayLabel, slotClock, VIEWINGS_TEXT } from './strings';
import { useStoryViewing } from './useViewings';

const NAVY = '#15304D';
const GOLD = '#C5A36D';

interface Props {
  // The story being booked from; null while closed
  storyId: string | null;
  businessIdentityId: string;
  propertyId?: string;
  notify: (message: string) => void;
  onDismiss: () => void;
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

/**
 * Business Stories B3 «حجز معاينة»: the next two weeks' free slots of the
 * story's business (Kuwait time). Picking one sends a viewing request to
 * the chat, where the business accepts or offers another time. No hours
 * set: «تواصل لتحديد موعد» opens the chat instead.
 */
const ViewingSheet = forwardRef<BottomSheetModal, Props>(
  ({ storyId, businessIdentityId, propertyId, notify, onDismiss }, ref) => {
    const { slots, book, chatInstead } = useStoryViewing(storyId, notify);
    const days = slots.data?.days ?? [];
    const [day, setDay] = useState<string | null>(null);
    const [slot, setSlot] = useState<string | null>(null);
    // The first day once loaded (and again if the chosen one went)
    useEffect(() => {
      if (days.length && !days.some((d) => d.date === day)) setDay(days[0].date);
    }, [days, day]);
    const current = days.find((d) => d.date === day);
    const close = () => {
      if (ref && 'current' in ref) ref.current?.dismiss();
    };

    const body = slots.isLoading ? (
      <ActivityIndicator className="py-8" color={NAVY} />
    ) : slots.isError ? (
      <View className="items-center gap-2 py-6">
        <Text className="font-cairo-medium text-[14px] text-[#6B6A6A]">
          {VIEWINGS_TEXT.loadFailed}
        </Text>
        <TouchableOpacity testID="viewing-retry" onPress={() => void slots.refetch()}>
          <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
            {VIEWINGS_TEXT.retry}
          </Text>
        </TouchableOpacity>
      </View>
    ) : !slots.data?.available || days.length === 0 ? (
      <View className="gap-3 py-2">
        <Text
          testID="viewing-none"
          className="text-left font-cairo text-[14px] text-[#111111]"
          style={{ writingDirection: 'rtl' }}
        >
          {slots.data?.available ? VIEWINGS_TEXT.noSlots : VIEWINGS_TEXT.noHours}
        </Text>
        <View className="flex-row">
          <SheetButton
            testID="viewing-chat"
            label={VIEWINGS_TEXT.chatInstead}
            onPress={() => {
              close();
              void chatInstead(businessIdentityId, propertyId);
            }}
          />
        </View>
      </View>
    ) : (
      <View className="gap-3">
        <Text
          className="text-left font-cairo-semibold text-[14px] text-[#111111]"
          style={{ writingDirection: 'rtl' }}
        >
          {VIEWINGS_TEXT.pickDay}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {days.map((d) => (
            <Chip
              key={d.date}
              testID={`viewing-day-${d.date}`}
              label={dayLabel(d.date, d.weekday)}
              on={d.date === day}
              onPress={() => {
                setDay(d.date);
                setSlot(null);
              }}
            />
          ))}
        </ScrollView>
        <Text
          className="text-left font-cairo-semibold text-[14px] text-[#111111]"
          style={{ writingDirection: 'rtl' }}
        >
          {`${VIEWINGS_TEXT.pickTime} (${VIEWINGS_TEXT.kuwaitTime})`}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {current?.slots.map((s) => (
            <Chip
              key={s}
              testID={`viewing-slot-${s}`}
              label={slotClock(s)}
              on={s === slot}
              onPress={() => setSlot(s)}
            />
          ))}
        </View>
        <Text
          className="text-left font-cairo text-[12px] text-[#6B6A6A]"
          style={{ writingDirection: 'rtl' }}
        >
          {VIEWINGS_TEXT.requestHint}
        </Text>
        <View className="flex-row">
          <SheetButton
            testID="viewing-confirm"
            label={
              slot && current
                ? VIEWINGS_TEXT.confirm(`${dayLabel(current.date, current.weekday)} ${slotClock(slot)}`)
                : VIEWINGS_TEXT.pickFirst
            }
            disabled={!slot}
            loading={book.isPending}
            onPress={() => slot && book.mutate(slot, { onSuccess: close })}
          />
        </View>
      </View>
    );

    return (
      <ClientSheet
        ref={ref}
        testID="viewing-sheet"
        title={VIEWINGS_TEXT.sheetTitle}
        onDismiss={() => {
          setSlot(null);
          setDay(null);
          onDismiss();
        }}
      >
        <View className="pt-2">{body}</View>
      </ClientSheet>
    );
  },
);

ViewingSheet.displayName = 'ViewingSheet';

export default ViewingSheet;
