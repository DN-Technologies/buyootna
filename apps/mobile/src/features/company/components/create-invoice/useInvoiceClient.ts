import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery } from '@tanstack/react-query';
import { type RefObject, useEffect, useMemo, useState } from 'react';

import {
  contactOf,
  type InvoiceClient,
  isOutsideClient,
} from '@/features/company/components/invoice/invoiceClient';
import { parseContact } from '@/features/company-clients/contact';
import { useClientMutations } from '@/features/company-clients/hooks/useClientMutations';
import {
  type ClientCandidate,
  companyClientsService,
} from '@/shared/api/companyClients.service';
import {
  type InvoiceableClient,
  serviceInvoicesService,
} from '@/shared/api/serviceInvoices.service';
import { t } from '@/shared/i18n';

// A type, not an interface: expo-router's typed params need one
export type InvoiceClientParams = {
  // From an accepted request's اصدار فاتورة: its client and request
  requestId?: string;
  clientName?: string;
  // From a client's page: that client
  clientId?: string;
};

/**
 * Step 1's «العميل» (Figma 11057-13426 … 11064-14357): who the invoice is
 * for, «الاسم في الفاتورة», an outside client's contact, and the request
 * it's linked to (app users: their accepted or completed ones).
 */
export function useInvoiceClient(
  params: InvoiceClientParams,
  companyId: string | undefined,
  externalSheetRef: RefObject<BottomSheetModal | null>,
) {
  const clients = useClientMutations();
  const [client, setClient] = useState<InvoiceClient | null>(
    params.requestId && params.clientName
      ? {
          kind: 'user',
          identityId: null,
          name: params.clientName,
          avatarUrl: null,
          lastInvoiceAt: null,
        }
      : null,
  );
  // «الاسم في الفاتورة»: the name printed on it
  const [billedName, setBilledName] = useState(params.clientName ?? '');
  // An outside client's «رقم الهاتف أو البريد الالكتروني»
  const [contact, setContact] = useState('');
  const [requestId, setRequestId] = useState<string | null>(params.requestId ?? null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undo: () => void } | null>(null);

  // The company's accepted requests (linkable to an app user's invoice)
  const invoiceable = useQuery({
    queryKey: ['invoiceable-requests', companyId],
    queryFn: serviceInvoicesService.invoiceableClients,
    enabled: !!companyId,
  });

  // From a request: its client's account, once the requests are in
  useEffect(() => {
    if (!params.requestId || client?.kind !== 'user' || client.identityId) return;
    const r = invoiceable.data?.find((x) => x.requestId === params.requestId);
    if (r?.clientIdentityId) setClient({ ...client, identityId: r.clientIdentityId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceable.data]);

  // From a client's page: that client
  useEffect(() => {
    if (!params.clientId) return;
    void companyClientsService
      .get(params.clientId)
      .then((c) => {
        setClient({
          kind: 'list',
          clientId: c.id,
          identityId: c.clientIdentityId,
          name: c.name,
          avatarUrl: c.avatarUrl,
          isExternal: c.isExternal,
          phone: c.phone,
          email: c.email,
          lastInvoiceAt: c.invoices[0]?.issueDate ?? null,
        });
        setBilledName(c.name);
      })
      .catch(() => undefined);
  }, [params.clientId]);

  const clientIdentityId = client && client.kind !== 'external' ? client.identityId : null;
  const linkableRequests = useMemo(
    () =>
      clientIdentityId
        ? (invoiceable.data ?? []).filter((r) => r.clientIdentityId === clientIdentityId)
        : [],
    [invoiceable.data, clientIdentityId],
  );
  const linkedRequest: InvoiceableClient | null =
    (requestId && (invoiceable.data ?? []).find((r) => r.requestId === requestId)) || null;

  const contactCheck = client?.kind === 'external' ? parseContact(contact) : null;
  const contactError =
    contactCheck && 'error' in contactCheck && contact.trim() ? contactCheck.error : null;
  const isValid =
    !!client && billedName.trim().length > 0 && (!contactCheck || !('error' in contactCheck));

  // A newly picked client starts its own name, contact and request
  const choose = (next: InvoiceClient, name: string, typedContact = '') => {
    setClient(next);
    setBilledName(name);
    setContact(typedContact);
    setRequestId(null);
  };

  const pickCandidate = (c: ClientCandidate) =>
    choose(
      c.clientId
        ? {
            kind: 'list',
            clientId: c.clientId,
            identityId: c.identityId,
            name: c.name,
            avatarUrl: c.avatarUrl,
            isExternal: c.isExternal,
            phone: c.phone,
            email: c.email,
            lastInvoiceAt: c.lastInvoiceAt,
          }
        : {
            kind: 'user',
            identityId: c.identityId,
            name: c.name,
            avatarUrl: c.avatarUrl,
            lastInvoiceAt: c.lastInvoiceAt,
          },
      c.name,
    );

  // «+»: into «قائمة العملاء», with «تراجع»
  const addCandidate = async (c: ClientCandidate) => {
    if (!c.identityId) return;
    setAddingId(c.identityId);
    const entry = await clients.addUser(c.identityId);
    setAddingId(null);
    if (!entry) return;
    setToast({
      message: t('companyApp.invoice.clientAdded', { name: c.name }),
      undo: () => void clients.remove(entry.id),
    });
  };

  const pickExternal = (input: {
    name: string;
    phone?: string;
    email?: string;
    saveToClients: boolean;
  }) => {
    choose({ kind: 'external', ...input }, input.name, input.phone ?? input.email ?? '');
    externalSheetRef.current?.dismiss();
  };

  // The outside client's contact as it stands (typed in step 1)
  const outsideContact = (): { phone: string | null; email: string | null } => {
    if (client?.kind !== 'external') return contactOf(client);
    const parsed = parseContact(contact);
    return 'error' in parsed
      ? { phone: null, email: null }
      : { phone: parsed.phone ?? null, email: parsed.email ?? null };
  };

  /** Who the API is told the invoice is for. */
  const recipient = () => {
    if (!client) return {};
    if (client.kind === 'list') return { clientId: client.clientId };
    if (client.kind === 'user') return client.identityId ? { identityId: client.identityId } : {};
    const { phone, email } = outsideContact();
    return {
      clientPhone: phone ?? undefined,
      clientEmail: email ?? undefined,
      saveToClients: client.saveToClients || undefined,
    };
  };

  const reset = () => {
    setClient(null);
    setBilledName('');
    setContact('');
    setRequestId(null);
  };

  return {
    client,
    isOutside: isOutsideClient(client),
    isValid,
    pickCandidate,
    addCandidate,
    addingId,
    pickExternal,
    billedName,
    setBilledName,
    contact,
    setContact,
    contactError,
    linkable: !!clientIdentityId,
    linkableRequests,
    linkedRequest,
    requestId,
    setLinkedRequest: (r: InvoiceableClient | null) => setRequestId(r?.requestId ?? null),
    toast,
    dismissToast: () => setToast(null),
    outsideContact,
    recipient,
    reset,
  };
}
