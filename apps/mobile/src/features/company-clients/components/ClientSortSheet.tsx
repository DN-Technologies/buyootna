import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import type { ClientSort } from '@/shared/api/companyClients.service';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { SORT_OPTIONS } from '../constants';
import ClientSheet from './ClientSheet';

export function Radio({ on }: { on: boolean }) {
  return (
    <View
      className={`h-5 w-5 items-center justify-center rounded-full border ${
        on ? 'border-[#15304D]' : 'border-[#6B6A6A]'
      }`}
    >
      {on && <View className="h-2.5 w-2.5 rounded-full bg-[#15304D]" />}
    </View>
  );
}

/** A radio row (sort, status): the text on the right, the circle on the left. */
export function RadioRow({
  label,
  on,
  onPress,
  testID,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.8}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      className={`h-12 w-full flex-row items-center justify-between rounded-3xl border bg-white px-4 ${
        on ? 'border-[#15304D]' : 'border-[#ECECEC]'
      }`}
    >
      <Text
                style={TEXT_DIR}
        className={`${on ? 'font-cairo-semibold' : 'font-cairo-medium'} text-[14px] text-[#111111]`}
      >
        {label}
      </Text>
      <Radio on={on} />
    </TouchableOpacity>
  );
}

interface Props {
  selected: ClientSort;
  onSelect: (sort: ClientSort) => void;
}

// «الترتيب حسب» (frame 11068-151247): picking one closes it
const ClientSortSheet = forwardRef<BottomSheetModal, Props>(
  ({ selected, onSelect }, ref) => (
    <ClientSheet ref={ref} title={t('common.sortBy')} testID="client-sort-sheet">
      <View className="gap-2.5 pt-4">
        {SORT_OPTIONS.map((o) => (
          <RadioRow
            key={o.key}
            testID={`client-sort-${o.key}`}
            label={o.label}
            on={o.key === selected}
            onPress={() => {
              onSelect(o.key);
              if (ref && 'current' in ref) ref.current?.dismiss();
            }}
          />
        ))}
      </View>
    </ClientSheet>
  ),
);
ClientSortSheet.displayName = 'ClientSortSheet';
export default ClientSortSheet;
