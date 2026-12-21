import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import type {
  ClientStatus,
  CompanyClient,
} from '@/shared/api/companyClients.service';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { STATUS_BADGE, STATUS_ORDER } from '../constants';
import ClientSheet, { SheetButton } from './ClientSheet';
import { RadioRow } from './ClientSortSheet';
import ClientStatusBadge from './ClientStatusBadge';

interface Props {
  client: CompanyClient | null;
  saving: boolean;
  onSave: (status: ClientStatus) => void;
}

// «تغيير الحالة» (frames 11180-61794 / 11189-61876): the current one, then
// the others to pick from
const ClientStatusSheet = forwardRef<BottomSheetModal, Props>(
  ({ client, saving, onSave }, ref) => {
    const [picked, setPicked] = useState<ClientStatus | null>(null);
    useEffect(() => setPicked(null), [client]);
    const current = client?.status ?? 'ACTIVE';

    return (
      <ClientSheet ref={ref} title="تغيير الحالة" testID="client-status-sheet">
        <View className="gap-4 pt-4">
          <View className="h-[50px] flex-row items-center justify-between rounded-lg bg-[#F5F7F9] px-3">
            <Text
                style={TEXT_DIR} className="font-cairo-medium text-[14px] text-[#111111]">
              الحالة الحالية
            </Text>
            <ClientStatusBadge status={current} size={14} />
          </View>
          <Text
                style={TEXT_DIR} className="font-cairo-medium text-[14px] text-[#111111]">
            اختر الحالة الجديدة
          </Text>
          <View className="gap-2.5">
            {STATUS_ORDER.filter((s) => s !== current).map((s) => (
              <RadioRow
                key={s}
                testID={`client-status-option-${s}`}
                label={STATUS_BADGE[s].label}
                on={picked === s}
                onPress={() => setPicked(s)}
              />
            ))}
          </View>
          <View className="flex-row py-4">
            <SheetButton
              testID="client-status-save"
              label="حفظ التغييرات"
              disabled={!picked}
              loading={saving}
              onPress={() => picked && onSave(picked)}
            />
          </View>
        </View>
      </ClientSheet>
    );
  },
);
ClientStatusSheet.displayName = 'ClientStatusSheet';
export default ClientStatusSheet;
