import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { useCompanyClients } from '@/features/company-clients/hooks/useCompanyClients';
import CheckRow from '@/features/company-clients/lists/CheckRow';
import { LISTS_TEXT } from '@/features/company-clients/lists/strings';
import { useClientLists } from '@/features/company-clients/lists/useClientLists';
import { clientDisplayName } from '@/shared/api/companyClients.service';

import type { StoryAudienceChoice } from './audience';
import { AUDIENCE_TEXT } from './strings';

const NAVY = '#15304D';
const GOLD = '#C5A36D';

interface Props {
  value: StoryAudienceChoice;
  onChange: (choice: StoryAudienceChoice) => void;
}

type Mode = StoryAudienceChoice['mode'];

const MODES: { mode: Mode; title: string; hint: string; icon: 'globe' | 'users' | 'user-check' }[] = [
  { mode: 'EVERYONE', title: AUDIENCE_TEXT.everyone, hint: AUDIENCE_TEXT.everyoneHint, icon: 'globe' },
  { mode: 'ALL_CLIENTS', title: AUDIENCE_TEXT.allClients, hint: AUDIENCE_TEXT.allClientsHint, icon: 'users' },
  { mode: 'SELECTED', title: AUDIENCE_TEXT.selected, hint: AUDIENCE_TEXT.selectedHint, icon: 'user-check' },
];

const toggled = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];

/**
 * Business Stories A1 «الجمهور»: everyone (today's story), all the
 * business's clients, or chosen lists and clients. Only clients with the
 * app are offered: the others can't see stories. Nothing changes until
 * «تم».
 */
const AudienceSheet = forwardRef<BottomSheetModal, Props>(({ value, onChange }, ref) => {
  const [mode, setMode] = useState<Mode>(value.mode);
  const [listIds, setListIds] = useState<string[]>(value.listIds ?? []);
  const [clientIds, setClientIds] = useState<string[]>(value.clientIds ?? []);
  const selecting = mode === 'SELECTED';
  const lists = useClientLists(undefined, selecting);
  const book = useCompanyClients();
  const appClients = book.clients.filter((c) => !c.isExternal && !!c.clientIdentityId);
  const chosen = listIds.length + clientIds.length;
  const dismiss = () => {
    if (ref && 'current' in ref) ref.current?.dismiss();
  };
  // Opened again: start from what the composer has
  const reset = () => {
    setMode(value.mode);
    setListIds(value.listIds ?? []);
    setClientIds(value.clientIds ?? []);
  };

  const done = () => {
    onChange(
      mode === 'SELECTED'
        ? { mode, listIds, clientIds }
        : { mode },
    );
    dismiss();
  };

  return (
    <ClientSheet ref={ref} testID="audience-sheet" title={AUDIENCE_TEXT.title} onDismiss={reset}>
      {MODES.map((m) => {
        const on = mode === m.mode;
        return (
          <TouchableOpacity
            key={m.mode}
            testID={`audience-mode-${m.mode}`}
            activeOpacity={0.7}
            onPress={() => setMode(m.mode)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            className="flex-row items-center gap-3 py-2.5"
          >
            <View className="h-10 w-10 items-center justify-center rounded-full bg-[#F1F5F9]">
              <Feather name={m.icon} size={18} color={NAVY} />
            </View>
            <View className="flex-1">
              <Text className="text-left font-cairo-semibold text-[15px] text-[#111111]">
                {m.title}
              </Text>
              <Text className="text-left font-cairo text-[12px] text-[#6B6A6A]">{m.hint}</Text>
            </View>
            <View
              className="h-[22px] w-[22px] items-center justify-center rounded-full"
              style={{ borderWidth: 1.5, borderColor: on ? GOLD : '#CBD5E1' }}
            >
              {on && <View className="h-3 w-3 rounded-full" style={{ backgroundColor: GOLD }} />}
            </View>
          </TouchableOpacity>
        );
      })}

      {selecting && (
        <ScrollView
          testID="audience-picker"
          style={{ maxHeight: 320 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text className="mt-2 text-left font-cairo-semibold text-[13px] text-[#6B6A6A]">
            {AUDIENCE_TEXT.lists}
          </Text>
          {lists.isLoading ? (
            <ActivityIndicator className="py-3" color={NAVY} />
          ) : lists.lists.length === 0 ? (
            <Text className="py-2 text-left font-cairo text-[13px] text-[#6B6A6A]">
              {AUDIENCE_TEXT.noLists}
            </Text>
          ) : (
            lists.lists.map((l) => (
              <CheckRow
                key={l.id}
                testID={`audience-list-${l.id}`}
                title={l.name}
                subtitle={LISTS_TEXT.members(l.memberCount)}
                color={l.color}
                checked={listIds.includes(l.id)}
                onPress={() => setListIds((ids) => toggled(ids, l.id))}
              />
            ))
          )}
          <Text className="mt-3 text-left font-cairo-semibold text-[13px] text-[#6B6A6A]">
            {AUDIENCE_TEXT.clients}
          </Text>
          {book.isLoading ? (
            <ActivityIndicator className="py-3" color={NAVY} />
          ) : appClients.length === 0 ? (
            <Text className="py-2 text-left font-cairo text-[13px] text-[#6B6A6A]">
              {AUDIENCE_TEXT.noClients}
            </Text>
          ) : (
            appClients.map((c) => (
              <CheckRow
                key={c.id}
                testID={`audience-client-${c.id}`}
                title={clientDisplayName(c)}
                avatar={{ uri: c.avatarUrl, name: c.name }}
                checked={clientIds.includes(c.id)}
                onPress={() => setClientIds((ids) => toggled(ids, c.id))}
              />
            ))
          )}
        </ScrollView>
      )}

      {mode !== 'EVERYONE' && (
        <Text
          testID="audience-help"
          className="mt-2 text-left font-cairo text-[12px] leading-[18px] text-[#6B6A6A]"
        >
          {AUDIENCE_TEXT.help}
        </Text>
      )}
      <View className="flex-row py-2">
        <SheetButton
          testID="audience-done"
          label={AUDIENCE_TEXT.done(selecting ? chosen : 0)}
          disabled={selecting && chosen === 0}
          onPress={done}
        />
      </View>
    </ClientSheet>
  );
});
AudienceSheet.displayName = 'AudienceSheet';
export default AudienceSheet;
