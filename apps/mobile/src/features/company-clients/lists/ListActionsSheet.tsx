import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

import ClientSheet from '../components/ClientSheet';
import { LISTS_TEXT } from './strings';

export type ListAction = 'rename' | 'delete';

/** A list's ⋮: rename, delete (in the client page's menu style). */
const ListActionsSheet = forwardRef<
  BottomSheetModal,
  { onAction: (action: ListAction) => void }
>(({ onAction }, ref) => {
  const items: { key: ListAction; label: string; danger?: boolean }[] = [
    { key: 'rename', label: LISTS_TEXT.rename },
    { key: 'delete', label: LISTS_TEXT.deleteList, danger: true },
  ];
  return (
    <ClientSheet ref={ref} testID="client-list-actions-sheet">
      <View className="py-2">
        {items.map((item) => (
          <TouchableOpacity
            key={item.key}
            testID={`client-list-action-${item.key}`}
            activeOpacity={0.7}
            onPress={() => {
              if (ref && 'current' in ref) ref.current?.dismiss();
              onAction(item.key);
            }}
            className="py-3.5"
          >
            <Text
              className="font-cairo-medium text-[18px]"
              style={{
                ...TEXT_DIR,
                color: item.danger ? '#D12121' : '#111111',
              }}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ClientSheet>
  );
});
ListActionsSheet.displayName = 'ListActionsSheet';
export default ListActionsSheet;
