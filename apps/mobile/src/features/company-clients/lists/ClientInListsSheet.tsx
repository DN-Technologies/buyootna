import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import ClientSheet from '../components/ClientSheet';
import CheckRow from './CheckRow';
import { LISTS_TEXT } from './strings';
import { useClientListMutations, useClientLists } from './useClientLists';

interface Props {
  clientId: string;
  open: boolean;
  onManage: () => void;
}

/**
 * «قوائم العميل» on a client's page: tick a list to add the client, untick
 * to take it out. Only loads while open.
 */
const ClientInListsSheet = forwardRef<BottomSheetModal, Props>(
  ({ clientId, open, onManage }, ref) => {
    const { lists, isLoading } = useClientLists(clientId, open);
    const m = useClientListMutations();

    return (
      <ClientSheet ref={ref} testID="client-in-lists-sheet" title={LISTS_TEXT.clientListsTitle}>
        {isLoading ? (
          <ActivityIndicator className="py-8" color="#C5A36D" />
        ) : lists.length === 0 ? (
          <Text
            testID="client-in-lists-empty"
            className="py-8 text-center font-cairo text-[14px] text-[#6B6A6A]"
          >
            {LISTS_TEXT.clientListsEmpty}
          </Text>
        ) : (
          // A plain ScrollView, as in «اضافة عميل»: the sheet sizes itself to it
          <ScrollView style={{ maxHeight: 380 }} keyboardShouldPersistTaps="handled">
            {lists.map((l) => (
              <CheckRow
                key={l.id}
                testID={`client-in-list-${l.id}`}
                title={l.name}
                subtitle={LISTS_TEXT.members(l.memberCount)}
                color={l.color}
                checked={!!l.hasClient}
                disabled={m.busy}
                onPress={() =>
                  void (l.hasClient
                    ? m.removeMembers(l.id, [clientId])
                    : m.addMembers(l.id, [clientId]))
                }
              />
            ))}
          </ScrollView>
        )}
        <View className="items-center py-2">
          <TouchableOpacity testID="client-in-lists-manage" onPress={onManage} hitSlop={8}>
            <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
              {LISTS_TEXT.manageLists}
            </Text>
          </TouchableOpacity>
        </View>
      </ClientSheet>
    );
  },
);
ClientInListsSheet.displayName = 'ClientInListsSheet';
export default ClientInListsSheet;
