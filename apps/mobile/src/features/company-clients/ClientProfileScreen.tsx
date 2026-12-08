import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ReactNode, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { handleSubscriptionRequired } from '@/features/company/utils/subscriptionRequired';
import InvoiceDetailsSheet from '@/features/service-invoices/components/InvoiceDetailsSheet';
import { formatDay, formatMoney } from '@/features/service-invoices/format';
import { chatService } from '@/shared/api/chat.service';
import {
  clientDisplayName,
  type ClientNote,
} from '@/shared/api/companyClients.service';
import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import Avatar from '@/shared/components/ui/Avatar';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

import BottomBar from './components/BottomBar';
import {
  ClientInvoiceCard,
  NoteCard,
  RequestCard,
  SectionHeader,
} from './components/ClientCards';
import ClientMenu, { type ClientMenuHandle } from './components/ClientMenu';
import ClientNoteSheet, { type NoteSheetMode } from './components/ClientNoteSheet';
import ClientsHeader from './components/ClientsHeader';
import { SheetButton } from './components/ClientSheet';
import ClientStatusBadge from './components/ClientStatusBadge';
import Pills from './components/Pills';
import StatCard from './components/StatCard';
import { activityLine, requestsLine } from './constants';
import { useClientMutations } from './hooks/useClientMutations';
import { useCompanyClient } from './hooks/useCompanyClients';
import { useInvoiceActions } from './hooks/useInvoiceActions';
import { ClientInListsSheet } from './lists';
import { LISTS_TEXT } from './lists/strings';

type Tab = 'overview' | 'requests' | 'invoices' | 'notes';
const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'نظرة عامة' },
  { key: 'requests', label: 'الطلبات' },
  { key: 'invoices', label: 'الفواتير' },
  { key: 'notes', label: 'الملاحظات' },
];

type RequestPill = 'PENDING' | 'RESPONDED' | 'ACCEPTED' | 'REJECTED';
const REQUEST_PILLS: { key: RequestPill; label: string }[] = [
  { key: 'PENDING', label: 'قيد الانتظار' },
  { key: 'RESPONDED', label: 'تم الرد' },
  { key: 'ACCEPTED', label: 'مقبولة' },
  { key: 'REJECTED', label: 'مرفوضة' },
];

/** A row of the details boxes: the label on the right, the value on the left. */
function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between gap-2.5">
      <Text
                style={{ writingDirection: 'rtl' }} className="font-cairo-semibold text-[13px] text-[#6B6A6A]">{label}</Text>
      {typeof children === 'string' ? (
        <Text
                style={{ writingDirection: 'rtl' }}
          className="shrink font-cairo-medium text-[14px] text-[#111111]"
          numberOfLines={1}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

function InfoBox({ children }: { children: ReactNode }) {
  return <View className="gap-5 rounded-md bg-[#F9FAFE] p-3">{children}</View>;
}

/**
 * A client's page (Figma 11071-151310): نظرة عامة / الطلبات / الفواتير /
 * الملاحظات, the row menu on ⋮, «ابدأ المحادثة» (app users) and «اصدار
 * فاتورة».
 */
export default function ClientProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { client, isLoading, isRefetching, refetch } = useCompanyClient(id);
  const m = useClientMutations();
  const inv = useInvoiceActions();
  // Business Stories A3: «القوائم»; an office's book has no invoices
  const listsOn = useFeatureFlag('business-stories');
  const isOffice = useAuthStore((s) => s.activeIdentity?.type === 'OFFICE');
  const [listsOpen, setListsOpen] = useState(false);
  const listsRef = useRef<BottomSheetModal>(null);

  const [tab, setTab] = useState<Tab>('overview');
  const [requestPill, setRequestPill] = useState<RequestPill>('PENDING');
  const [invoice, setInvoice] = useState<ServiceInvoice | null>(null);
  const [note, setNote] = useState<ClientNote | null>(null);
  const [noteMode, setNoteMode] = useState<NoteSheetMode>('view');
  const [opening, setOpening] = useState(false);

  const menuRef = useRef<ClientMenuHandle>(null);
  const invoiceRef = useRef<BottomSheetModal>(null);
  const noteRef = useRef<BottomSheetModal>(null);

  if (isLoading || !client) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8F8F8]">
        <ClientsHeader title="" onBack={() => router.back()} />
        <ActivityIndicator className="mt-10" color="#15304D" />
      </SafeAreaView>
    );
  }

  const name = clientDisplayName(client);
  const requests = client.requests.filter((r) => r.status === requestPill);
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

  const startChat = async () => {
    if (!client.clientIdentityId || opening) return;
    setOpening(true);
    try {
      const conversation = await chatService.createConversation(client.clientIdentityId);
      router.push(`/chat/${conversation.id}` as never);
    } catch (e: any) {
      if (!handleSubscriptionRequired(e, router))
        showAlert('تنبيه', getApiErrorMessage(e, 'تعذر بدء المحادثة مع العميل'));
    } finally {
      setOpening(false);
    }
  };
  const issueInvoice = () =>
    router.push({ pathname: '/create-invoice', params: { clientId: client.id } } as never);

  const requestsSection = (horizontal: boolean) => (
    <View className="gap-3">
      <View className="gap-2">
        <SectionHeader
          testID="client-requests"
          title="الطلبات"
          onSeeAll={horizontal ? () => setTab('requests') : undefined}
        />
        <Pills
          testID="client-request-pills"
          options={REQUEST_PILLS}
          selected={requestPill}
          onSelect={setRequestPill}
        />
      </View>
      {requests.length === 0 ? (
        <Text
                style={{ writingDirection: 'rtl' }} className="px-4 font-cairo text-[13px] text-[#6B6A6A]">لا توجد طلبات</Text>
      ) : horizontal ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {requests.map((r) => (
            <RequestCard key={r.id} request={r} width={285} onPress={() => openRequest(r.id)} />
          ))}
        </ScrollView>
      ) : (
        <View className="gap-3 px-4">
          {requests.map((r) => (
            <RequestCard key={r.id} request={r} onPress={() => openRequest(r.id)} />
          ))}
        </View>
      )}
    </View>
  );

  const invoicesSection = (horizontal: boolean) => (
    <View className="gap-3">
      <SectionHeader
        testID="client-invoices"
        title="فواتير الخدمات"
        onSeeAll={horizontal ? () => setTab('invoices') : undefined}
      />
      {client.invoices.length === 0 ? (
        <Text
                style={{ writingDirection: 'rtl' }} className="px-4 font-cairo text-[13px] text-[#6B6A6A]">لا توجد فواتير</Text>
      ) : horizontal ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {client.invoices.map((i) => (
            <ClientInvoiceCard key={i.id} invoice={i} width={297} onPress={() => openInvoice(i)} />
          ))}
        </ScrollView>
      ) : (
        <View className="gap-3 px-4">
          {client.invoices.map((i) => (
            <ClientInvoiceCard key={i.id} invoice={i} onPress={() => openInvoice(i)} />
          ))}
        </View>
      )}
    </View>
  );

  const notesSection = (horizontal: boolean) => (
    <View className="gap-3">
      <SectionHeader
        testID="client-notes"
        title="ملاحظات"
        onSeeAll={horizontal ? () => setTab('notes') : undefined}
      />
      {client.notes.length === 0 ? (
        <Text
                style={{ writingDirection: 'rtl' }} className="px-4 font-cairo text-[13px] text-[#6B6A6A]">لا توجد ملاحظات</Text>
      ) : horizontal ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {client.notes.map((n) => (
            <NoteCard key={n.id} note={n} width={297} onPress={() => openNote(n)} />
          ))}
        </ScrollView>
      ) : (
        <View className="gap-3 px-4">
          {client.notes.map((n) => (
            <NoteCard key={n.id} note={n} onPress={() => openNote(n)} />
          ))}
          <TouchableOpacity
            testID="client-notes-add"
            activeOpacity={0.8}
            onPress={() => menuRef.current?.addNote(client)}
            className="h-11 items-center justify-center rounded-full border border-[#15304D]"
          >
            <Text
                style={{ writingDirection: 'rtl' }} className="font-cairo-semibold text-[14px] text-[#15304D]">+ اضافة ملاحظة</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader
        title={name}
        onBack={() => router.back()}
        onMore={() => menuRef.current?.open(client)}
      />
      <View className="flex-row border-b border-[#EBECEE] px-4">
        {TABS.filter((t) => !isOffice || t.key !== 'invoices').map((t) => {
          const on = t.key === tab;
          return (
            <TouchableOpacity
              key={t.key}
              testID={`client-tab-${t.key}`}
              activeOpacity={0.8}
              onPress={() => setTab(t.key)}
              className="h-11 flex-1 items-center justify-end"
            >
              <Text
                style={{ writingDirection: 'rtl' }}
                className={`pb-2 text-[15px] ${on ? 'font-almarai-bold text-[#C5A36D]' : 'font-almarai text-[#6B6A6A]'}`}
              >
                {t.label}
              </Text>
              <View
                className="h-0.5 w-full rounded-t-md"
                style={{ backgroundColor: on ? '#C5A36D' : 'transparent' }}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 130, gap: 20 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        {tab === 'overview' && (
          <>
            <View className="gap-2 px-4">
              <View className="flex-row gap-2">
                <StatCard
                  label="إجمالي الطلبات"
                  value={String(client.requestsCount)}
                  icon={require('@/assets/icons/clients/stat-requests.svg')}
                  tint="#E6E2EE"
                />
                <StatCard
                  label="طلبات نشطة"
                  value={String(client.activeRequests)}
                  icon={require('@/assets/icons/clients/stat-pending.svg')}
                  tint="#EBEEE2"
                />
              </View>
              <View className="flex-row gap-2">
                <StatCard
                  label="طلبات مكتملة"
                  value={String(client.completedRequests)}
                  icon={require('@/assets/icons/clients/stat-done.svg')}
                  iconSize={12.8}
                  tint="#CFE9D9"
                />
                {!isOffice && (
                  <StatCard
                    label="إجمالي الفواتير"
                    value={String(client.invoicesCount)}
                    icon={require('@/assets/icons/clients/stat-receipt.svg')}
                    iconSize={16}
                    tint="#E9CFDF"
                  />
                )}
              </View>

              <View
                testID="client-details"
                className="gap-2 rounded-md border-[0.5px] border-[#ECECEC] bg-white px-[14px] py-4"
              >
                <View className="flex-row items-center gap-3 py-2">
                  <View className="h-11 w-11 overflow-hidden rounded-full">
                    <Avatar uri={client.avatarUrl} name={client.name} />
                  </View>
                  <View className="flex-1 gap-1.5">
                    <Text
                style={{ writingDirection: 'rtl' }} className="font-cairo-bold text-[15px] text-[#111111]" numberOfLines={1}>
                      {client.name}
                    </Text>
                    <Text
                style={{ writingDirection: 'rtl' }} className="font-cairo text-[14px] text-[#6B6A6A]">
                      {isOffice
                        ? requestsLine(client.requestsCount)
                        : activityLine(client.requestsCount, client.invoicesCount)}
                    </Text>
                  </View>
                  <View className="flex-row gap-1.5">
                    {client.phone && (
                      <TouchableOpacity
                        testID="client-call"
                        activeOpacity={0.7}
                        onPress={() => void Linking.openURL(`tel:${client.phone}`)}
                        className="h-7 w-10 items-center justify-center rounded-3xl border border-[#15304D]"
                      >
                        <Image
                          source={require('@/assets/icons/clients/call.svg')}
                          style={{ width: 20, height: 20 }}
                        />
                      </TouchableOpacity>
                    )}
                    {client.clientIdentityId && (
                      <TouchableOpacity
                        testID="client-chat-icon"
                        activeOpacity={0.7}
                        onPress={startChat}
                        className="h-7 w-10 items-center justify-center rounded-3xl border border-[#C5A36D]"
                      >
                        <Image
                          source={require('@/assets/icons/clients/chat-bubble.svg')}
                          style={{ width: 20, height: 20 }}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                <InfoBox>
                  <InfoRow label="الاسم الداخلي">{client.internalName || '—'}</InfoRow>
                  <InfoRow label="الحالة">
                    <ClientStatusBadge status={client.status} />
                  </InfoRow>
                  <InfoRow label="رقم الهاتف">{client.phone || '—'}</InfoRow>
                  <InfoRow label="البريد الالكتروني">{client.email || '—'}</InfoRow>
                </InfoBox>
                <InfoBox>
                  <InfoRow label="نوع العميل">
                    {client.isExternal ? 'خارج التطبيق' : 'مسجل على بيوتنا'}
                  </InfoRow>
                  <InfoRow label="تاريخ الإضافة">{formatDay(client.createdAt)}</InfoRow>
                  <InfoRow label="آخر تعامل">{formatDay(client.lastDealtAt)}</InfoRow>
                </InfoBox>
                {listsOn && (
                  <TouchableOpacity
                    testID="client-lists-open"
                    activeOpacity={0.8}
                    onPress={() => {
                      setListsOpen(true);
                      listsRef.current?.present();
                    }}
                  >
                    <InfoBox>
                      <InfoRow label={LISTS_TEXT.clientLists}>
                        <Text
                          style={{ writingDirection: 'rtl' }}
                          className="font-cairo-semibold text-[14px] text-[#15304D]"
                        >
                          {`${LISTS_TEXT.manageLists} ‹`}
                        </Text>
                      </InfoRow>
                    </InfoBox>
                  </TouchableOpacity>
                )}
                {!isOffice && (
                <InfoBox>
                  <InfoRow label="إجمالي قيمة الفواتير">
                    <Text
                style={{ writingDirection: 'rtl' }} className="font-cairo-bold text-[14px] text-[#15A72B]">
                      {formatMoney(client.invoicesTotal)}
                    </Text>
                  </InfoRow>
                </InfoBox>
                )}
              </View>
            </View>
            {!client.isExternal && requestsSection(true)}
            {!isOffice && invoicesSection(true)}
            {notesSection(true)}
          </>
        )}
        {tab === 'requests' && requestsSection(false)}
        {tab === 'invoices' && !isOffice && invoicesSection(false)}
        {tab === 'notes' && notesSection(false)}
      </ScrollView>

      {/* Under RTL the first sits on the right: «اصدار فاتورة». An office
          has no invoices, so with an outside client the bar has nothing */}
      {(!isOffice || !!client.clientIdentityId) && (
        <BottomBar>
          {!isOffice && (
            <SheetButton testID="client-issue-invoice" label="اصدار فاتورة" onPress={issueInvoice} />
          )}
          {client.clientIdentityId && (
            <TouchableOpacity
              testID="client-start-chat"
              activeOpacity={0.85}
              onPress={startChat}
              disabled={opening}
              className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-3xl bg-[#D9E2EE]"
            >
              <Image
                source={require('@/assets/icons/clients/chat.svg')}
                style={{ width: 20, height: 20 }}
              />
              <Text
                  style={{ writingDirection: 'rtl' }} className="font-cairo-bold text-[14px] text-[#15304D]">ابدأ المحادثة</Text>
            </TouchableOpacity>
          )}
        </BottomBar>
      )}

      {listsOn && (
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
          showAlert('حذف الملاحظة', 'سيتم حذف هذه الملاحظة نهائياً.', [
            { text: 'تراجع', style: 'cancel' },
            {
              text: 'حذف',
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
