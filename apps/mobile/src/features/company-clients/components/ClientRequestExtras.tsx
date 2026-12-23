import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import InvoiceDetailsSheet from '@/features/service-invoices/components/InvoiceDetailsSheet';
import { formatMoney } from '@/features/service-invoices/format';
import {
  type ClientNote,
  companyClientsService,
} from '@/shared/api/companyClients.service';
import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { useClientMutations } from '../hooks/useClientMutations';
import { useInvoiceActions } from '../hooks/useInvoiceActions';
import { ClientInvoiceCard, NoteCard, SectionHeader } from './ClientCards';
import ClientNoteSheet, { type NoteSheetMode } from './ClientNoteSheet';
import StatCard from './StatCard';

export type ClientRequestTab = 'details' | 'invoices' | 'notes';
const TABS: { key: ClientRequestTab; label: string }[] = [
  { key: 'details', label: t('companyApp.requests.details') },
  { key: 'invoices', label: t('officeApp.more.invoices') },
  { key: 'notes', label: t('clients.notes') },
];

/** The request's tabs when opened from a client's page (frame 11180-33943). */
export function ClientRequestTabs({
  tab,
  onChange,
}: {
  tab: ClientRequestTab;
  onChange: (t: ClientRequestTab) => void;
}) {
  return (
    <View className="flex-row border-b border-[#EBECEE] px-4">
      {TABS.map((t) => {
        const on = t.key === tab;
        return (
          <TouchableOpacity
            key={t.key}
            testID={`client-request-tab-${t.key}`}
            activeOpacity={0.8}
            onPress={() => onChange(t.key)}
            className="h-11 flex-1 items-center justify-end"
          >
            <Text
                style={TEXT_DIR}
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
  );
}

export function useClientRequestExtras(clientId?: string, requestId?: string) {
  const identityId = useAuthStore((s) => s.activeIdentity?.id);
  return useQuery({
    queryKey: ['company-clients', 'request', identityId, clientId, requestId],
    queryFn: () => companyClientsService.requestExtras(clientId!, requestId!),
    enabled: !!identityId && !!clientId && !!requestId,
  });
}

interface Props {
  clientId: string;
  requestId: string;
  // 'stats': the two cards on top of تفاصيل الطلب; 'lists': its invoices
  // and notes under the details; 'invoices' / 'notes': the full tabs
  mode: 'stats' | 'lists' | 'invoices' | 'notes';
  onSeeAll?: (t: ClientRequestTab) => void;
}

/**
 * The request's invoices (count, value) and the company's notes on it,
 * opened from a client's page. Notes added here are tied to the request.
 */
export default function ClientRequestExtras({ clientId, requestId, mode, onSeeAll }: Props) {
  const { data, refetch } = useClientRequestExtras(clientId, requestId);
  const m = useClientMutations();
  const inv = useInvoiceActions();
  const invoiceRef = useRef<BottomSheetModal>(null);
  const noteRef = useRef<BottomSheetModal>(null);
  const [invoice, setInvoice] = useState<ServiceInvoice | null>(null);
  const [note, setNote] = useState<ClientNote | null>(null);
  const [noteMode, setNoteMode] = useState<NoteSheetMode>('add');

  if (mode === 'stats') {
    return (
      <View className="flex-row gap-2 pb-4 pt-4">
        <StatCard
          testID="client-request-invoices-count"
          label={t('clients.stats.invoices')}
          value={String(data?.invoicesCount ?? 0)}
          icon={require('@/assets/icons/clients/stat-requests.svg')}
          tint="#E6E2EE"
        />
        <StatCard
          testID="client-request-invoices-total"
          label={t('clients.stats.invoicesValue')}
          value={formatMoney(data?.invoicesTotal ?? 0)}
          valueColor="#15A72B"
          icon={require('@/assets/icons/clients/stat-receipt.svg')}
          iconSize={16}
          tint="#E9CFDF"
        />
      </View>
    );
  }

  const horizontal = mode === 'lists';
  const showInvoices = mode !== 'notes';
  const showNotes = mode !== 'invoices';
  const invoices = data?.invoices ?? [];
  const notes = data?.notes ?? [];

  const openNote = (n: ClientNote | null) => {
    setNote(n);
    setNoteMode(n ? 'view' : 'add');
    noteRef.current?.present();
  };

  const list = <T,>(
    items: T[],
    render: (item: T, width?: number) => React.ReactNode,
    empty: string,
  ) =>
    items.length === 0 ? (
      <Text
                style={TEXT_DIR} className="px-4 font-cairo text-[13px] text-[#6B6A6A]">{empty}</Text>
    ) : horizontal ? (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
      >
        {items.map((i) => render(i, 297))}
      </ScrollView>
    ) : (
      <View className="gap-3 px-4">{items.map((i) => render(i))}</View>
    );

  return (
    <View className={`gap-5 ${horizontal ? '-mx-4 pt-2' : 'pt-4'}`}>
      {showInvoices && (
        <View className="gap-3">
          <SectionHeader
            testID="client-request-invoices"
            title={t('officeApp.more.invoices')}
            onSeeAll={horizontal ? () => onSeeAll?.('invoices') : undefined}
          />
          {list(
            invoices,
            (i, width) => (
              <ClientInvoiceCard
                key={i.id}
                invoice={i}
                width={width}
                onPress={() => {
                  setInvoice(i);
                  invoiceRef.current?.present();
                }}
              />
            ),
            t('clients.request.noInvoices'),
          )}
        </View>
      )}
      {showNotes && (
        <View className="gap-3">
          <SectionHeader
            testID="client-request-notes"
            title={t('companyApp.requests.notes')}
            onSeeAll={horizontal ? () => onSeeAll?.('notes') : undefined}
          />
          {list(
            notes,
            (n, width) => (
              <NoteCard key={n.id} note={n} width={width} onPress={() => openNote(n)} />
            ),
            t('clients.request.noNotes'),
          )}
          {!horizontal && (
            <View className="px-4">
              <TouchableOpacity
                testID="client-request-note-add"
                activeOpacity={0.8}
                onPress={() => openNote(null)}
                className="h-11 items-center justify-center rounded-full border border-[#15304D]"
              >
                <Text
                style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#15304D]">
                  {t('clients.addNotePlus')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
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
          if (paid) {
            setInvoice(paid);
            void refetch();
          }
        }}
        isMarkingPaid={inv.isMarkingPaid}
        onCancel={(i) =>
          inv.cancel(i, (c) => {
            setInvoice(c);
            void refetch();
          })
        }
        isCancelling={inv.isCancelling}
      />
      <ClientNoteSheet
        ref={noteRef}
        mode={noteMode}
        note={note}
        saving={m.busy}
        onAdd={async (body) => {
          if (await m.addNote(clientId, { ...body, requestId })) noteRef.current?.dismiss();
        }}
        onEdit={() => setNoteMode('edit')}
        onSave={async (text) => {
          if (note && (await m.updateNote(clientId, note.id, { body: text })))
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
                  if (note && (await m.removeNote(clientId, note.id)))
                    noteRef.current?.dismiss();
                })(),
            },
          ])
        }
      />
    </View>
  );
}
