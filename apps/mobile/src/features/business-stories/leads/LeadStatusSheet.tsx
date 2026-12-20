import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useState } from 'react';
import { Text, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { RadioRow } from '@/features/company-clients/components/ClientSortSheet';
import SheetField from '@/features/company-clients/components/SheetField';
import type { LeadStatus, ManualLeadStatus } from '@/shared/api/leads.service';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { LeadStatusChip } from './LeadParts';
import { LEADS_TEXT, MANUAL_STATUS_LABEL, MANUAL_STATUSES } from './strings';

interface Props {
  current: LeadStatus;
  saving: boolean;
  onSave: (status: ManualLeadStatus, note: string) => void;
}

/**
 * «تغيير الحالة» on a lead: the current stage, then مؤهل / تم / خسارة with
 * an optional note (a reason when lost). The other stages come from what the
 * customer does, never from here.
 */
const LeadStatusSheet = forwardRef<BottomSheetModal, Props>(
  ({ current, saving, onSave }, ref) => {
    const [picked, setPicked] = useState<ManualLeadStatus | null>(null);
    const [note, setNote] = useState('');
    const reset = () => {
      setPicked(null);
      setNote('');
    };

    return (
      <ClientSheet
        ref={ref}
        title={LEADS_TEXT.changeStatus}
        testID="lead-status-sheet"
        onDismiss={reset}
      >
        <View className="gap-4 pt-4">
          <View className="h-[50px] flex-row items-center justify-between rounded-lg bg-[#F5F7F9] px-3">
            <Text
              style={TEXT_DIR}
              className="font-cairo-medium text-[14px] text-[#111111]"
            >
              {LEADS_TEXT.current}
            </Text>
            <LeadStatusChip status={current} />
          </View>
          <Text
            style={TEXT_DIR}
            className="font-cairo-medium text-[14px] text-[#111111]"
          >
            {LEADS_TEXT.pick}
          </Text>
          <View className="gap-2.5">
            {MANUAL_STATUSES.filter((s) => s !== current).map((s) => (
              <RadioRow
                key={s}
                testID={`lead-status-option-${s}`}
                label={MANUAL_STATUS_LABEL[s]}
                on={picked === s}
                onPress={() => setPicked(s)}
              />
            ))}
          </View>
          <SheetField
            testID="lead-status-note"
            label={LEADS_TEXT.note}
            required={false}
            value={note}
            onChangeText={setNote}
            maxLength={500}
            placeholder={picked === 'LOST' ? LEADS_TEXT.lostPlaceholder : LEADS_TEXT.notePlaceholder}
          />
          <View className="flex-row py-4">
            <SheetButton
              testID="lead-status-save"
              label={LEADS_TEXT.save}
              disabled={!picked}
              loading={saving}
              onPress={() => picked && onSave(picked, note.trim())}
            />
          </View>
        </View>
      </ClientSheet>
    );
  },
);
LeadStatusSheet.displayName = 'LeadStatusSheet';
export default LeadStatusSheet;
