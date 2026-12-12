import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import {
  clientDisplayName,
  type CompanyClient,
} from '@/shared/api/companyClients.service';

import ClientSheet, { SheetButton } from '../components/ClientSheet';
import CheckRow from './CheckRow';
import { LISTS_TEXT } from './strings';

interface Props {
  // The whole book, and the ones already in the list (not offered again)
  clients: CompanyClient[];
  memberIds: Set<string>;
  saving: boolean;
  onAdd: (clientIds: string[]) => void;
}

/** «إضافة عملاء إلى القائمة»: pick several clients of the book at once. */
const PickClientsSheet = forwardRef<BottomSheetModal, Props>(
  ({ clients, memberIds, saving, onAdd }, ref) => {
    const [picked, setPicked] = useState<Set<string>>(new Set());
    const candidates = clients.filter((c) => !memberIds.has(c.id));
    const toggle = (id: string) =>
      setPicked((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });

    return (
      <ClientSheet
        ref={ref}
        testID="client-list-pick-sheet"
        title={LISTS_TEXT.addClientsTitle}
        onDismiss={() => setPicked(new Set())}
      >
        {candidates.length === 0 ? (
          <Text
            testID="client-list-pick-empty"
            className="py-8 text-center font-cairo text-[14px] text-[#6B6A6A]"
          >
            {LISTS_TEXT.allInList}
          </Text>
        ) : (
          // A plain ScrollView, as in «اضافة عميل»: the sheet sizes itself to it
          <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
            {candidates.map((c) => (
              <CheckRow
                key={c.id}
                testID={`client-list-pick-${c.id}`}
                title={clientDisplayName(c)}
                subtitle={c.phone ?? c.email ?? undefined}
                avatar={{ uri: c.avatarUrl, name: c.name }}
                checked={picked.has(c.id)}
                onPress={() => toggle(c.id)}
              />
            ))}
          </ScrollView>
        )}
        <View className="flex-row py-2">
          <SheetButton
            testID="client-list-pick-add"
            label={LISTS_TEXT.addSelected(picked.size)}
            disabled={picked.size === 0}
            loading={saving}
            onPress={() => {
              onAdd([...picked]);
              setPicked(new Set());
            }}
          />
        </View>
      </ClientSheet>
    );
  },
);
PickClientsSheet.displayName = 'PickClientsSheet';
export default PickClientsSheet;
