import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ClientPreferencesSection from '@/features/business-stories/preferences/ClientPreferencesSection';
import InvoiceDetailsSheet from '@/features/service-invoices/components/InvoiceDetailsSheet';
import { clientDisplayName, type ClientNote } from '@/shared/api/companyClients.service';
import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { ClientInvoiceCard, NoteCard } from './components/ClientCards';
import ClientMenu, { type ClientMenuHandle } from './components/ClientMenu';
import ClientNoteSheet, { type NoteSheetMode } from './components/ClientNoteSheet';
import ClientsHeader from './components/ClientsHeader';
import { useClientMutations } from './hooks/useClientMutations';
import { useCompanyClient } from './hooks/useCompanyClients';
import { useInvoiceActions } from './hooks/useInvoiceActions';
import { ClientInListsSheet } from './lists';
import ClientOverviewCard from './profile/ClientOverviewCard';
import ClientProfileBar from './profile/ClientProfileBar';
import ClientProfileTabs, { type ClientTab } from './profile/ClientProfileTabs';
import ClientRequestsSection, { type RequestPill } from './profile/ClientRequestsSection';
import ClientSection from './profile/ClientSection';
import { useStartClientChat } from './profile/useStartClientChat';

/**
 * A client's page (Figma 11071-151310): نظرة عامة / الطلبات / الفواتير /
 * الملاحظات, the row menu on ⋮, «ابدأ المحادثة» (app users) and «اصدار
 * فاتورة». Its parts are in ./profile; this screen holds the state and
 * the sheets.
 */
export default function ClientProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { client, isLoading, isRefetching, refetch } = useCompanyClient(id);
  const m = useClientMutations();
  const inv = useInvoiceActions();
  const chat = useStartClientChat(client?.clientIdentityId);
  // Business Stories (A3 «القوائم», D1 «التفضيلات»); an office's book has
  // no invoices
  const storiesOn = useFeatureFlag('business-stories');
  const isOffice = useAuthStore((s) => s.activeIdentity?.type === 'OFFICE');

  const [tab, setTab] = useState<ClientTab>('overview');
  const [requestPill, setRequestPill] = useState<RequestPill>('PENDING');
  const [invoice, setInvoice] = useState<ServiceInvoice | null>(null);
  const [note, setNote] = useState<ClientNote | null>(null);
  const [noteMode, setNoteMode] = useState<NoteSheetMode>('view');
  const [listsOpen, setListsOpen] = useState(false);

  const menuRef = useRef<ClientMenuHandle>(null);
  const invoiceRef = useRef<BottomSheetModal>(null);
  const noteRef = useRef<BottomSheetModal>(null);
  const listsRef = useRef<BottomSheetModal>(null);

  if (isLoading || !client) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8F8F8]">
        <ClientsHeader title="" onBack={() => router.back()} />
        <ActivityIndicator className="mt-10" color="#15304D" />
      </SafeAreaView>
    );
  }

  const openRequest = (requestId: string) =>
    router.push({
      pathname: '/(company)/(requests)/[id]',
      params: { id: requestId, clientId: client.id },
    } as never);
  const openInvoice = (i: ServiceInvoice) => {
    setInvoice(i);
    invoiceRef.current?.present();
  };
  const openNote = (n: ClientNote) => {
    setNote(n);
    setNoteMode('view');
    noteRef.current?.present();
  };
  const openLists = () => {
    setListsOpen(true);
    listsRef.current?.present();
  };
  const issueInvoice = () =>
    router.push({ pathname: '/create-invoice', params: { clientId: client.id } } as never);

  // The overview shows each part as a sideways row; its own tab as a list
  const requestsSection = (horizontal: boolean) => (
    <ClientRequestsSection
      requests={client.requests}
      pill={requestPill}
      onPill={setRequestPill}
      horizontal={horizontal}
      onSeeAll={() => setTab('requests')}
      onOpen={openRequest}
    />
  );
  const invoicesSection = (horizontal: boolean) => (
    <ClientSection
      testID="client-invoices"
      title={t('officeApp.more.serviceInvoices')}
      items={client.invoices}
      keyOf={(i) => i.id}
      renderItem={(i, width) => (
        <ClientInvoiceCard invoice={i} width={width} onPress={() => openInvoice(i)} />
      )}
      emptyText={t('clients.noInvoices')}
      horizontal={horizontal}
      cardWidth={297}
      onSeeAll={() => setTab('invoices')}
    />
  );
  const notesSection = (horizontal: boolean) => (
    <ClientSection
      testID="client-notes"
      title={t('companyApp.requests.notes')}
      items={client.notes}
      keyOf={(n) => n.id}
      renderItem={(n, width) => <NoteCard note={n} width={width} onPress={() => openNote(n)} />}
      emptyText={t('clients.noNotes')}
      horizontal={horizontal}
      cardWidth={297}
      onSeeAll={() => setTab('notes')}
      footer={
        <TouchableOpacity
          testID="client-notes-add"
          activeOpacity={0.8}
          onPress={() => menuRef.current?.addNote(client)}
          className="h-11 items-center justify-center rounded-full border border-[#15304D]"
        >
          <Text
            style={TEXT_DIR}
            className="font-cairo-semibold text-[14px] text-[#15304D]"
          >
            {t('clients.addNotePlus')}
          </Text>
        </TouchableOpacity>
      }
    />
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader
        title={clientDisplayName(client)}
        onBack={() => router.back()}
        onMore={() => menuRef.current?.open(client)}
      />
      <ClientProfileTabs tab={tab} onChange={setTab} isOffice={isOffice} />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 130, gap: 20 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        {tab === 'overview' && (
          <>
            <ClientOverviewCard
              client={client}
              isOffice={isOffice}
              onChat={() => void chat.startChat()}
              onOpenLists={storiesOn ? openLists : undefined}
            />
            {/* Business Stories D1 «التفضيلات» */}
            {storiesOn && <ClientPreferencesSection clientId={client.id} />}
            {!client.isExternal && requestsSection(true)}
            {!isOffice && invoicesSection(true)}
            {notesSection(true)}
          </>
        )}
        {tab === 'requests' && requestsSection(false)}
        {tab === 'invoices' && !isOffice && invoicesSection(false)}
        {tab === 'notes' && notesSection(false)}
      </ScrollView>

      <ClientProfileBar
        isOffice={isOffice}
        canChat={!!client.clientIdentityId}
        opening={chat.opening}
        onIssueInvoice={issueInvoice}
        onChat={() => void chat.startChat()}
      />

      {storiesOn && (
        <ClientInListsSheet
          ref={listsRef}
          clientId={client.id}
          open={listsOpen}
          onManage={() => {
            listsRef.current?.dismiss();
            router.push('/client-lists' as never);
          }}
        />
      )}
      <InvoiceDetailsSheet
        ref={invoiceRef}
        invoice={invoice}
        mode="company"
        isExporting={inv.isExporting}
        onDownload={inv.exportOne}
        onShare={inv.shareOne}
        onMarkPaid={async (i) => {
          const paid = await inv.markPaid(i);
          if (paid) setInvoice(paid);
        }}
        isMarkingPaid={inv.isMarkingPaid}
        onCancel={(i) => inv.cancel(i, (c) => setInvoice(c))}
        isCancelling={inv.isCancelling}
      />
      <ClientNoteSheet
        ref={noteRef}
        mode={noteMode}
        note={note}
        saving={m.busy}
        onAdd={() => undefined}
        onEdit={() => setNoteMode('edit')}
        onSave={async (body) => {
          if (note && (await m.updateNote(client.id, note.id, { body })))
            noteRef.current?.dismiss();
        }}
        onDelete={() =>
          showAlert(t('clients.deleteNote'), t('clients.deleteNoteBody'), [
            { text: t('bstories.scheduling.keep'), style: 'cancel' },
            {
              text: t('officeApp.delete'),
              style: 'destructive',
              onPress: () =>
                void (async () => {
                  if (note && (await m.removeNote(client.id, note.id)))
                    noteRef.current?.dismiss();
                })(),
            },
          ])
        }
      />
      <ClientMenu ref={menuRef} onRemoved={() => router.back()} />
    </SafeAreaView>
  );
}
