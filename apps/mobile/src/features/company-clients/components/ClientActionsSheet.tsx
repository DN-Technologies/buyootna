import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import type { CompanyClient } from '@/shared/api/companyClients.service';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import ClientSheet from './ClientSheet';

export type ClientAction = 'name' | 'mark' | 'status' | 'pin' | 'note' | 'remove';

interface Props {
  client: CompanyClient | null;
  onAction: (action: ClientAction) => void;
}

/**
 * ⋮ on a client (frames 11124-242330 / 11168-31816): «اضافة اسم داخلي»
 * until it has one, then «تمييز العميل»; status, pin, a note, removal.
 */
const ClientActionsSheet = forwardRef<BottomSheetModal, Props>(
  ({ client, onAction }, ref) => {
    const items: { key: ClientAction; label: string; danger?: boolean }[] = [
      client?.internalName
        ? { key: 'mark', label: 'تمييز العميل' }
        : { key: 'name', label: 'اضافة اسم داخلي' },
      { key: 'status', label: 'تغيير الحالة' },
      {
        key: 'pin',
        label: client?.pinned ? 'إلغاء التثبيت' : 'التثبيت في أعلى القائمة',
      },
      { key: 'note', label: 'اضافة ملاحظة' },
      { key: 'remove', label: 'الحذف من قائمة العملاء', danger: true },
    ];
    return (
      <ClientSheet ref={ref} testID="client-actions-sheet">
        <View className="py-2">
          {items.map((item) => (
            <TouchableOpacity
              key={item.key}
              testID={`client-action-${item.key}`}
              activeOpacity={0.7}
              onPress={() => {
                if (ref && 'current' in ref) ref.current?.dismiss();
                onAction(item.key);
              }}
              className="py-3.5"
            >
              <Text
                className="font-cairo-medium text-[18px]"
                style={{ ...TEXT_DIR, color: item.danger ? '#D12121' : '#111111' }}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ClientSheet>
    );
  },
);
ClientActionsSheet.displayName = 'ClientActionsSheet';
export default ClientActionsSheet;
