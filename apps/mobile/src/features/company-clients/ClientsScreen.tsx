import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ReceivedSharesBanner from '@/features/business-stories/preferences/ReceivedSharesBanner';
import type { ClientCandidate } from '@/shared/api/companyClients.service';
import ListRowSkeleton from '@/shared/components/skeletons/ListRowSkeleton';
import UndoToast from '@/shared/components/ui/UndoToast';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { INPUT_ALIGN, INPUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';

import AddClientSheet from './components/AddClientSheet';
import BottomBar from './components/BottomBar';
import ClientListItem from './components/ClientListItem';
import ClientMenu, { type ClientMenuHandle } from './components/ClientMenu';
import ClientsHeader from './components/ClientsHeader';
import { SheetButton } from './components/ClientSheet';
import ClientSortSheet from './components/ClientSortSheet';
import ExternalClientSheet from './components/ExternalClientSheet';
import Pills from './components/Pills';
import StatCard from './components/StatCard';
import { FILTER_PILLS } from './constants';
import { useClientMutations } from './hooks/useClientMutations';
import { useCompanyClients } from './hooks/useCompanyClients';

/**
 * «قائمة العملاء» (Figma 11012-44629): search, the filter pills and sort,
 * the four cards, the clients (pinned first), «اضافة عميل».
 */
export default function ClientsScreen() {
  const router = useRouter();
  // Business Stories A3: «القوائم»
  const listsOn = useFeatureFlag('business-stories');
  const list = useCompanyClients();
  const m = useClientMutations();

  const sortRef = useRef<BottomSheetModal>(null);
  const addRef = useRef<BottomSheetModal>(null);
  const externalRef = useRef<BottomSheetModal>(null);
  const menuRef = useRef<ClientMenuHandle>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undo: () => void } | null>(
    null,
  );
  const dismissToast = useCallback(() => setToast(null), []);

  const added = (id: string, name: string) =>
    setToast({
      message: t('clients.addedToast', { name }),
      undo: () => void m.remove(id),
    });

  const addUser = async (c: ClientCandidate) => {
    if (!c.identityId) return;
    setAddingId(c.identityId);
    const entry = await m.addUser(c.identityId);
    setAddingId(null);
    if (entry) added(entry.id, c.name);
  };

  const s = list.stats;
  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={t('officeApp.more.clients')} onBack={() => router.back()} />

      <View className="h-[42px] flex-row items-center gap-2 px-4">
        <View className="h-[42px] flex-1 flex-row items-center gap-1.5 rounded-[64px] border-[0.5px] border-[#ECECEC] bg-white px-[14px]">
          <Image
            source={require('@/assets/icons/clients/search.svg')}
            style={{ width: 22, height: 22 }}
          />
          <View className="h-[19px] w-px bg-[#ECECEC]" />
          <TextInput
            testID="clients-search"
            value={list.search}
            onChangeText={(t) => list.setSearch(latinDigits(t))}
            placeholder={t('clients.searchPlaceholder')}
            placeholderTextColor="#989898"
            autoCapitalize="none"
            textAlign={INPUT_ALIGN}
            className="h-full flex-1 font-cairo text-[13px] text-[#111111]"
            style={INPUT_DIR}
          />
        </View>
        {listsOn && (
          <TouchableOpacity
            testID="clients-lists"
            activeOpacity={0.7}
            onPress={() => router.push('/client-lists' as never)}
            accessibilityLabel={t('clients.lists.title')}
            className="h-9 flex-row items-center justify-center rounded-full border-[0.5px] border-[#C5A36D] px-3"
          >
            <Text className="font-cairo-semibold text-[13px] text-[#15304D]">{t('clients.lists.title')}</Text>
          </TouchableOpacity>
        )}
        {/* Business Stories A2 «الشرائح الذكية» */}
        {listsOn && (
          <TouchableOpacity
            testID="clients-segments"
            activeOpacity={0.7}
            onPress={() => router.push('/segments' as never)}
            accessibilityLabel={t('bstories.segments.entry')}
            className="h-9 flex-row items-center justify-center rounded-full border-[0.5px] border-[#C5A36D] px-3"
          >
            <Text className="font-cairo-semibold text-[13px] text-[#15304D]">{t('bstories.segments.entry')}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          testID="clients-sort"
          activeOpacity={0.7}
          onPress={() => sortRef.current?.present()}
          className="h-9 w-9 items-center justify-center rounded-full border-[0.5px] border-[#C5A36D]"
        >
          <Image
            source={require('@/assets/icons/clients/filter.svg')}
            style={{ width: 22, height: 22 }}
          />
        </TouchableOpacity>
      </View>

      <View className="pb-3 pt-2">
        <Pills
          testID="clients-filter"
          options={FILTER_PILLS}
          selected={list.filter}
          onSelect={list.setFilter}
        />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={list.isRefetching} onRefresh={list.refetch} />
        }
      >
        <View className="gap-2 px-4">
          {/* Under RTL the first card sits on the right */}
          <View className="flex-row gap-2">
            <StatCard
              testID="clients-stat-total"
              label={t('clients.stats.total')}
              value={String(s?.total ?? 0)}
              icon={require('@/assets/icons/clients/stat-total.svg')}
              tint="#E6E2EE"
            />
            <StatCard
              testID="clients-stat-new"
              label={t('clients.stats.newThisMonth')}
              value={String(s?.newThisMonth ?? 0)}
              icon={require('@/assets/icons/clients/stat-new.svg')}
              tint="#EEE9E2"
            />
          </View>
          <View className="flex-row gap-2">
            <StatCard
              testID="clients-stat-active"
              label={t('clients.stats.withActive')}
              value={String(s?.withActiveRequests ?? 0)}
              icon={require('@/assets/icons/clients/stat-active.svg')}
              iconSize={12.8}
              tint="#CFE9D9"
            />
            <StatCard
              testID="clients-stat-external"
              label={t('clients.filter.external')}
              value={String(s?.external ?? 0)}
              icon={require('@/assets/icons/clients/stat-external.svg')}
              iconSize={16}
              tint="#E9CFD0"
            />
          </View>
        </View>

        {/* Business Stories D1: customers who shared their searches */}
        {listsOn && <ReceivedSharesBanner />}

        <View className="gap-2 px-4">
          {list.isLoading ? (
            [1, 2, 3].map((k) => <ListRowSkeleton key={k} />)
          ) : list.clients.length === 0 ? (
            <View testID="clients-empty" className="items-center gap-1 py-10">
              <Text
                style={TEXT_DIR} className="font-cairo-semibold text-[15px] text-[#111111]">
                {list.isSearching ? t('officeApp.noResults') : t('clients.empty')}
              </Text>
              <Text className="text-center font-cairo text-[13px] text-[#6B6A6A]">
                {list.isSearching
                  ? t('clients.emptySearchHint')
                  : t('clients.emptyHint')}
              </Text>
            </View>
          ) : (
            list.clients.map((c) => (
              <ClientListItem
                key={c.id}
                client={c}
                onPress={() => router.push(`/company-client/${c.id}` as never)}
                onLongPress={() => menuRef.current?.open(c)}
              />
            ))
          )}
        </View>
      </ScrollView>

      <BottomBar>
        <SheetButton
          testID="clients-add"
          label={t('clients.add')}
          onPress={() => {
            setAddOpen(true);
            addRef.current?.present();
          }}
        />
      </BottomBar>

      <ClientSortSheet ref={sortRef} selected={list.sort} onSelect={list.setSort} />
      <AddClientSheet
        ref={addRef}
        open={addOpen}
        addingId={addingId}
        onAdd={addUser}
        onExternal={() => {
          addRef.current?.dismiss();
          setTimeout(() => externalRef.current?.present(), 250);
        }}
      />
      <ExternalClientSheet
        ref={externalRef}
        offerSave={false}
        saving={m.busy}
        onSubmit={async ({ name, phone, email }) => {
          const entry = await m.addExternal({ name, phone, email });
          if (entry) {
            externalRef.current?.dismiss();
            added(entry.id, name);
          }
        }}
      />
      <ClientMenu ref={menuRef} />
      <UndoToast
        testID="clients-toast"
        visible={!!toast}
        message={toast?.message ?? ''}
        onUndo={() => {
          toast?.undo();
          setToast(null);
        }}
        onDismiss={dismissToast}
      />
    </SafeAreaView>
  );
}
