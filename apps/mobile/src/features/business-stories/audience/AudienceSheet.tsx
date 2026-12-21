import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { useCompanyClients } from '@/features/company-clients/hooks/useCompanyClients';
import CheckRow from '@/features/company-clients/lists/CheckRow';
import { LISTS_TEXT } from '@/features/company-clients/lists/strings';
import { useClientLists } from '@/features/company-clients/lists/useClientLists';
import type { ClientList } from '@/shared/api/clientLists.service';
import { clientDisplayName, type CompanyClient } from '@/shared/api/companyClients.service';
import { FORWARD_CHEVRON } from '@/shared/utils/rtlText';

import { matchedClients } from '../matching/strings';
import { useSegments } from '../segments/useSegments';
import type { StoryAudienceChoice } from './audience';
import AudiencePreviewSheet from './AudiencePreviewSheet';
import { AUDIENCE_TEXT } from './strings';
import { useAudiencePreview } from './useAudiencePreview';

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

function SectionTitle({ children }: { children: string }) {
  return (
    <Text className="mt-2 text-left font-cairo-semibold text-[13px] text-[#6B6A6A]">
      {children}
    </Text>
  );
}

function Note({ children }: { children: string }) {
  return <Text className="py-2 text-left font-cairo text-[13px] text-[#6B6A6A]">{children}</Text>;
}

/** Lists then app clients, each with a box: picking who's in, or who's out (A4). */
function PickRows({
  prefix,
  tone,
  lists,
  clients,
  listIds,
  clientIds,
  onList,
  onClient,
  loading,
}: {
  prefix: string;
  tone: 'gold' | 'exclude';
  lists: ClientList[];
  clients: CompanyClient[];
  listIds: string[];
  clientIds: string[];
  onList: (id: string) => void;
  onClient: (id: string) => void;
  loading: boolean;
}) {
  return (
    <>
      <SectionTitle>{AUDIENCE_TEXT.lists}</SectionTitle>
      {loading ? (
        <ActivityIndicator className="py-3" color={NAVY} />
      ) : lists.length === 0 ? (
        <Note>{AUDIENCE_TEXT.noLists}</Note>
      ) : (
        lists.map((l) => (
          <CheckRow
            key={l.id}
            testID={`${prefix}-list-${l.id}`}
            title={l.name}
            subtitle={LISTS_TEXT.members(l.memberCount)}
            color={l.color}
            tone={tone}
            checked={listIds.includes(l.id)}
            onPress={() => onList(l.id)}
          />
        ))
      )}
      <SectionTitle>{AUDIENCE_TEXT.clients}</SectionTitle>
      {loading ? (
        <ActivityIndicator className="py-3" color={NAVY} />
      ) : clients.length === 0 ? (
        <Note>{AUDIENCE_TEXT.noClients}</Note>
      ) : (
        clients.map((c) => (
          <CheckRow
            key={c.id}
            testID={`${prefix}-client-${c.id}`}
            title={clientDisplayName(c)}
            avatar={{ uri: c.avatarUrl, name: c.name }}
            tone={tone}
            checked={clientIds.includes(c.id)}
            onPress={() => onClient(c.id)}
          />
        ))
      )}
    </>
  );
}

/**
 * Business Stories «الجمهور»: everyone (today's story), all the business's
 * clients, or chosen lists and clients (A1); then, closed by default,
 * «استثناء» to leave out lists or clients whatever brought them in (A4).
 * Only clients with the app are offered: the others can't see stories.
 * Nothing changes until «تم».
 */
const AudienceSheet = forwardRef<BottomSheetModal, Props>(({ value, onChange }, ref) => {
  const [mode, setMode] = useState<Mode>(value.mode);
  const [listIds, setListIds] = useState<string[]>(value.listIds ?? []);
  const [clientIds, setClientIds] = useState<string[]>(value.clientIds ?? []);
  // A2: «شرائح ذكية», worked out at publish
  const [segmentIds, setSegmentIds] = useState<string[]>(value.segmentIds ?? []);
  // D2: the matches picked for the linked ad, kept or taken out here
  const [matchOn, setMatchOn] = useState(!!value.match);
  const match = matchOn ? value.match : undefined;
  const [exListIds, setExListIds] = useState<string[]>(value.exclude?.listIds ?? []);
  const [exClientIds, setExClientIds] = useState<string[]>(value.exclude?.clientIds ?? []);
  const [excluding, setExcluding] = useState(exListIds.length + exClientIds.length > 0);
  const selecting = mode === 'SELECTED';
  const isPrivate = mode !== 'EVERYONE';
  const lists = useClientLists(undefined, isPrivate);
  const book = useCompanyClients();
  const segments = useSegments(selecting);
  const appClients = book.clients.filter((c) => !c.isExternal && !!c.clientIdentityId);
  const chosen = listIds.length + clientIds.length + segmentIds.length + (match ? 1 : 0);
  const excluded = exListIds.length + exClientIds.length;
  const dismiss = () => {
    if (ref && 'current' in ref) ref.current?.dismiss();
  };
  // A5: the draft as it stands, counted live; «عرض الجمهور» shows who
  const exclude = excluded > 0 ? { exclude: { listIds: exListIds, clientIds: exClientIds } } : {};
  const draft: StoryAudienceChoice =
    mode === 'SELECTED'
      ? {
          mode,
          listIds,
          clientIds,
          ...(segmentIds.length ? { segmentIds } : {}),
          ...(match ? { match } : {}),
          ...exclude,
        }
      : mode === 'ALL_CLIENTS'
        ? { mode, ...exclude }
        : { mode };
  const live = useAudiencePreview(draft, isPrivate);
  const previewSheet = useRef<BottomSheetModal>(null);
  // Opened again: start from what the composer has
  const reset = () => {
    setMode(value.mode);
    setListIds(value.listIds ?? []);
    setClientIds(value.clientIds ?? []);
    setSegmentIds(value.segmentIds ?? []);
    setMatchOn(!!value.match);
    setExListIds(value.exclude?.listIds ?? []);
    setExClientIds(value.exclude?.clientIds ?? []);
    setExcluding((value.exclude?.listIds?.length ?? 0) + (value.exclude?.clientIds?.length ?? 0) > 0);
  };

  // Changed outside (matches picked, the ad changed): start from it
  const [from, setFrom] = useState(value);
  if (from !== value) {
    setFrom(value);
    reset();
  }

  const done = () => {
    onChange(draft);
    dismiss();
  };

  return (
    <>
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

      {isPrivate && (
        <ScrollView
          testID="audience-picker"
          style={{ maxHeight: 320 }}
          keyboardShouldPersistTaps="handled"
        >
          {selecting && value.match && (
            <CheckRow
              testID="audience-match"
              title={AUDIENCE_TEXT.matches}
              subtitle={matchedClients(value.match.clientIds.length)}
              tone="gold"
              checked={matchOn}
              onPress={() => setMatchOn((on) => !on)}
            />
          )}
          {selecting && (segments.data?.length ?? 0) > 0 && (
            <>
              <SectionTitle>{AUDIENCE_TEXT.segments}</SectionTitle>
              {segments.data!.map((g) => (
                <CheckRow
                  key={g.id}
                  testID={`audience-segment-${g.id}`}
                  title={g.name}
                  subtitle={AUDIENCE_TEXT.segmentHint(g.count)}
                  tone="gold"
                  checked={segmentIds.includes(g.id)}
                  onPress={() => setSegmentIds((ids) => toggled(ids, g.id))}
                />
              ))}
            </>
          )}
          {selecting && (
            <PickRows
              prefix="audience"
              tone="gold"
              lists={lists.lists}
              clients={appClients}
              listIds={listIds}
              clientIds={clientIds}
              onList={(id) => setListIds((ids) => toggled(ids, id))}
              onClient={(id) => setClientIds((ids) => toggled(ids, id))}
              loading={lists.isLoading || book.isLoading}
            />
          )}

          <TouchableOpacity
            testID="audience-exclude-toggle"
            activeOpacity={0.7}
            onPress={() => setExcluding((v) => !v)}
            accessibilityRole="button"
            accessibilityState={{ expanded: excluding }}
            className="mt-3 flex-row items-center gap-2 py-2"
          >
            <Feather name="user-minus" size={16} color="#DC2626" />
            <Text className="flex-1 text-left font-cairo-semibold text-[14px] text-[#111111]">
              {excluded > 0
                ? `${AUDIENCE_TEXT.exclude} · ${AUDIENCE_TEXT.excludedCount(excluded)}`
                : AUDIENCE_TEXT.exclude}
            </Text>
            <Feather name={excluding ? 'chevron-up' : 'chevron-down'} size={18} color="#6B6A6A" />
          </TouchableOpacity>
          {excluding && (
            <>
              <Text className="text-left font-cairo text-[12px] text-[#6B6A6A]">
                {AUDIENCE_TEXT.excludeHint}
              </Text>
              <PickRows
                prefix="audience-exclude"
                tone="exclude"
                lists={lists.lists}
                clients={appClients}
                listIds={exListIds}
                clientIds={exClientIds}
                onList={(id) => setExListIds((ids) => toggled(ids, id))}
                onClient={(id) => setExClientIds((ids) => toggled(ids, id))}
                loading={lists.isLoading || book.isLoading}
              />
            </>
          )}
        </ScrollView>
      )}

      {isPrivate && (selecting ? chosen > 0 : true) && (
        <View className="mt-2 flex-row items-center gap-2">
          <Text
            testID="audience-count"
            className="flex-1 text-left font-cairo-semibold text-[14px] text-[#15304D]"
          >
            {live.preview
              ? AUDIENCE_TEXT.willSee(live.preview.total)
              : live.isLoading
                ? '…'
                : ''}
          </Text>
          <TouchableOpacity
            testID="audience-show"
            activeOpacity={0.7}
            onPress={() => previewSheet.current?.present()}
            accessibilityRole="button"
            className="flex-row items-center gap-1 py-1"
          >
            <Text className="font-cairo-semibold text-[13px]" style={{ color: GOLD }}>
              {AUDIENCE_TEXT.showAudience}
            </Text>
            <Feather name={FORWARD_CHEVRON} size={16} color={GOLD} />
          </TouchableOpacity>
        </View>
      )}
      {isPrivate && (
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
    {/* A sibling, not inside: opening it hides the audience sheet (and
        anything in it) until it closes */}
    <AudiencePreviewSheet
      ref={previewSheet}
      preview={live.preview}
      loading={live.isLoading}
      failed={live.isError}
    />
    </>
  );
});
AudienceSheet.displayName = 'AudienceSheet';
export default AudienceSheet;
