import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { clientDisplayName } from '@/shared/api/companyClients.service';
import ListRowSkeleton from '@/shared/components/skeletons/ListRowSkeleton';
import { showAlert } from '@/shared/utils/alert';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import BottomBar from '../components/BottomBar';
import ClientListItem from '../components/ClientListItem';
import ClientsHeader from '../components/ClientsHeader';
import { SheetButton } from '../components/ClientSheet';
import { useCompanyClients } from '../hooks/useCompanyClients';
import ListActionsSheet, { type ListAction } from './ListActionsSheet';
import ListNameSheet from './ListNameSheet';
import PickClientsSheet from './PickClientsSheet';
import { LISTS_TEXT } from './strings';
import { useClientListMutations, useClientLists } from './useClientLists';

/**
 * Business Stories A3: one list's members. «إضافة عملاء» picks several
 * clients of the book at once; a long press takes one out of the list (it
 * stays in the book). ⋮ renames or deletes the list.
 */
export default function ClientListScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const listId = id ?? '';
  const { lists } = useClientLists();
  const list = lists.find((l) => l.id === listId);
  const members = useCompanyClients(listId);
  const book = useCompanyClients();
  const m = useClientListMutations();
  const actionsRef = useRef<BottomSheetModal>(null);
  const nameRef = useRef<BottomSheetModal>(null);
  const pickRef = useRef<BottomSheetModal>(null);
  const memberIds = useMemo(
    () => new Set(members.clients.map((c) => c.id)),
    [members.clients],
  );

  const onAction = (action: ListAction) => {
    if (action === 'rename') nameRef.current?.present();
    else
      showAlert(LISTS_TEXT.deleteConfirmTitle, LISTS_TEXT.deleteConfirmBody, [
        { text: LISTS_TEXT.cancel, style: 'cancel' },
        {
          text: LISTS_TEXT.delete,
          style: 'destructive',
          onPress: () =>
            void m.remove(listId).then((ok) => {
              if (ok) router.back();
            }),
        },
      ]);
  };

  const removeMember = (clientId: string, name: string) =>
    showAlert(LISTS_TEXT.removeFromList, name, [
      { text: LISTS_TEXT.cancel, style: 'cancel' },
      {
        text: LISTS_TEXT.removeFromList,
        style: 'destructive',
        onPress: () => void m.removeMembers(listId, [clientId]),
      },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader
        title={list?.name ?? LISTS_TEXT.title}
        onBack={() => router.back()}
        onMore={() => actionsRef.current?.present()}
      />
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 16, gap: 8 }}
        refreshControl={
          <RefreshControl refreshing={members.isRefetching} onRefresh={members.refetch} />
        }
      >
        {list && (
          <Text
            testID="client-list-count"
            className="pb-1 font-cairo text-[13px] text-[#6B6A6A]"
            style={TEXT_DIR}
          >
            {LISTS_TEXT.members(list.memberCount)}
          </Text>
        )}
        {members.isLoading ? (
          [1, 2, 3].map((k) => <ListRowSkeleton key={k} />)
        ) : members.clients.length === 0 ? (
          <View testID="client-list-empty" className="items-center gap-1 py-10">
            <Text
              style={TEXT_DIR}
              className="font-cairo-semibold text-[15px] text-[#111111]"
            >
              {LISTS_TEXT.membersEmptyTitle}
            </Text>
            <Text className="text-center font-cairo text-[13px] text-[#6B6A6A]">
              {LISTS_TEXT.membersEmptyBody}
            </Text>
          </View>
        ) : (
          members.clients.map((c) => (
            <ClientListItem
              key={c.id}
              client={c}
              onPress={() => router.push(`/company-client/${c.id}` as never)}
              onLongPress={() => removeMember(c.id, clientDisplayName(c))}
            />
          ))
        )}
      </ScrollView>

      <BottomBar>
        <SheetButton
          testID="client-list-add"
          label={LISTS_TEXT.addClients}
          onPress={() => pickRef.current?.present()}
        />
      </BottomBar>

      <ListActionsSheet ref={actionsRef} onAction={onAction} />
      <ListNameSheet
        ref={nameRef}
        initialName={list?.name ?? ''}
        saving={m.busy}
        onSave={(name) =>
          void m.rename(listId, name).then((ok) => {
            if (ok) nameRef.current?.dismiss();
          })
        }
      />
      <PickClientsSheet
        ref={pickRef}
        clients={book.clients}
        memberIds={memberIds}
        saving={m.busy}
        onAdd={(ids) =>
          void m.addMembers(listId, ids).then((ok) => {
            if (ok) pickRef.current?.dismiss();
          })
        }
      />
    </SafeAreaView>
  );
}
