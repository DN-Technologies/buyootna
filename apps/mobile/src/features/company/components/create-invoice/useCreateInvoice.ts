import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import {
  contactOf,
  type InvoiceClient,
  isOutsideClient,
} from '@/features/company/components/invoice/invoiceClient';
import type { InvoiceItem } from '@/features/company/components/invoice/InvoiceItemsStep';
import { handleSubscriptionRequired } from '@/features/company/utils/subscriptionRequired';
import { parseContact } from '@/features/company-clients/contact';
import { useClientMutations } from '@/features/company-clients/hooks/useClientMutations';
import { companyService, type InvoiceSendOutcome } from '@/shared/api/company.service';
import {
  type ClientCandidate,
  companyClientsService,
} from '@/shared/api/companyClients.service';
import {
  type InvoiceableClient,
  type ServiceInvoice,
  serviceInvoicesService,
} from '@/shared/api/serviceInvoices.service';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { clientInvoiceHtml } from '@/shared/utils/invoicePdf/clientInvoice';
import { PAGE } from '@/shared/utils/invoicePdf/kit';
import { sharePdf } from '@/shared/utils/savePdfToDevice';

type WizardStep = 1 | 2 | 3;

function generateProvisionalInvoiceNo() {
  const year = new Date().getFullYear();
  const serial = 1 + Math.floor(Math.random() * 999999);
  return `INV-${year}-${String(serial).padStart(6, '0')}`;
}

/** What the success sheet says about an email / SMS that didn't go. */
export function deliveryNote(sent?: {
  email: InvoiceSendOutcome;
  sms: InvoiceSendOutcome;
}): string | null {
  if (!sent) return null;
  const lines: string[] = [];
  if (sent.email === 'failed') lines.push('تعذر ارسال البريد الالكتروني.');
  if (sent.email === 'limit')
    lines.push('لم يُرسل البريد: بلغت الحد اليومي لرسائل الفواتير.');
  if (sent.sms === 'failed') lines.push('تعذر ارسال الرسالة النصية.');
  if (sent.sms === 'no_allowance')
    lines.push('لم تُرسل الرسالة النصية: لا يوجد رصيد رسائل في باقتك.');
  return lines.length ? `${lines.join(' ')} يمكنك مشاركة الفاتورة بنفسك.` : null;
}

const VIA = { email: 'البريد الالكتروني', sms: 'رسالة نصية' } as const;

/**
 * اصدار فاتورة's three-step wizard: بيانات عامة → بنود الفاتورة →
 * مراجعة الفاتورة (Figma 10981-11064). The client is picked from «قائمة
 * العملاء» / the people it dealt with (it reaches them in the app, with or
 * without a request), or typed as a client outside the app, who can get
 * the private link by email / SMS.
 */
export function useCreateInvoice() {
  const router = useRouter();
  const { displayName, avatarUrl, activeIdentity } = useIdentity();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const queryClient = useQueryClient();
  const clients = useClientMutations();

  // From an accepted request's اصدار فاتورة (its client and request), or a
  // client's page (that client)
  const params = useLocalSearchParams<{
    requestId?: string;
    clientName?: string;
    clientId?: string;
  }>();

  const [step, setStep] = useState<WizardStep>(1);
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
  const [invoiceNo] = useState(generateProvisionalInvoiceNo);
  const [title, setTitle] = useState('');
  const [warrantyMonths, setWarrantyMonths] = useState('');
  const [issueDate, setIssueDate] = useState(new Date());
  // The invoice design's «المشروع», «الموقع» and «تاريخ الاستحقاق» (optional)
  const [project, setProject] = useState('');
  const [clientLocation, setClientLocation] = useState('');
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [issued, setIssued] = useState<ServiceInvoice | null>(null);
  const [sent, setSent] = useState<{ email: InvoiceSendOutcome; sms: InvoiceSendOutcome }>();
  const [isSharing, setIsSharing] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undo: () => void } | null>(null);

  const successSheetRef = useRef<BottomSheetModal>(null);
  const itemSheetRef = useRef<BottomSheetModal>(null);
  const discountSheetRef = useRef<BottomSheetModal>(null);
  const externalSheetRef = useRef<BottomSheetModal>(null);
  const requestSheetRef = useRef<BottomSheetModal>(null);
  const sendSheetRef = useRef<BottomSheetModal>(null);

  // The company's accepted requests (linkable to an app user's invoice)
  const invoiceable = useQuery({
    queryKey: ['invoiceable-requests', activeIdentity?.id],
    queryFn: serviceInvoicesService.invoiceableClients,
    enabled: !!activeIdentity?.id,
  });

  // From a request: its client's account, once the requests are in
  useEffect(() => {
    if (!params.requestId || client?.kind !== 'user' || client.identityId) return;
    const r = invoiceable.data?.find((x) => x.requestId === params.requestId);
    if (r?.clientIdentityId)
      setClient({ ...client, identityId: r.clientIdentityId });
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

  const clientIdentityId =
    client && client.kind !== 'external' ? client.identityId : null;
  const linkableRequests = useMemo(
    () =>
      clientIdentityId
        ? (invoiceable.data ?? []).filter((r) => r.clientIdentityId === clientIdentityId)
        : [],
    [invoiceable.data, clientIdentityId],
  );
  const linkedRequest: InvoiceableClient | null =
    (requestId && (invoiceable.data ?? []).find((r) => r.requestId === requestId)) || null;

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
    [items],
  );
  const appliedDiscount = Math.min(discount, subtotal);
  const total = subtotal - appliedDiscount;

  const contactCheck = client?.kind === 'external' ? parseContact(contact) : null;
  const contactError =
    contactCheck && 'error' in contactCheck && contact.trim() ? contactCheck.error : null;
  const isStep1Valid =
    !!client &&
    billedName.trim().length > 0 &&
    title.trim().length > 0 &&
    issueDate instanceof Date &&
    (!contactCheck || !('error' in contactCheck));
  const isCtaDisabled =
    (step === 1 && !isStep1Valid) ||
    (step === 2 && items.length === 0) ||
    isSubmitting;

  const pickCandidate = (c: ClientCandidate) => {
    setClient(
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
    );
    setBilledName(c.name);
    setContact('');
    setRequestId(null);
  };

  // «+»: into «قائمة العملاء», with «تراجع»
  const addCandidate = async (c: ClientCandidate) => {
    if (!c.identityId) return;
    setAddingId(c.identityId);
    const entry = await clients.addUser(c.identityId);
    setAddingId(null);
    if (!entry) return;
    setToast({
      message: `تم اضافة "${c.name}" الى قائمة عملائك بنجاح.`,
      undo: () => void clients.remove(entry.id),
    });
  };

  const pickExternal = (input: {
    name: string;
    phone?: string;
    email?: string;
    saveToClients: boolean;
  }) => {
    setClient({ kind: 'external', ...input });
    setBilledName(input.name);
    setContact(input.phone ?? input.email ?? '');
    setRequestId(null);
    externalSheetRef.current?.dismiss();
  };

  const addItem = (item: InvoiceItem) => {
    setItems((prev) => [...prev, item]);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const applyDiscount = (value: number) => {
    setDiscount(value);
  };

  // The outside client's contact as it stands (typed in step 1)
  const outsideContact = () => {
    if (client?.kind === 'external') {
      const parsed = parseContact(contact);
      return 'error' in parsed ? { phone: null, email: null } : {
        phone: parsed.phone ?? null,
        email: parsed.email ?? null,
      };
    }
    return contactOf(client);
  };

  const submit = async (send?: { email?: boolean; sms?: boolean }) => {
    if (isSubmitting || !client) return;
    // The keyboard closes as the button is pressed: what follows (the
    // success sheet, an error, the subscription prompt) opened under it (QA)
    Keyboard.dismiss();
    setIsSubmitting(true);
    const who =
      client.kind === 'list'
        ? { clientId: client.clientId }
        : client.kind === 'user'
          ? client.identityId
            ? { identityId: client.identityId }
            : {}
          : {
              clientPhone: outsideContact().phone ?? undefined,
              clientEmail: outsideContact().email ?? undefined,
              saveToClients: client.saveToClients || undefined,
            };
    try {
      const response = await companyService.createInvoice({
        ...who,
        clientName: billedName.trim(),
        requestId: requestId ?? undefined,
        send: send && (send.email || send.sms) ? send : undefined,
        title: title.trim(),
        warrantyMonths: warrantyMonths.trim() || undefined,
        issueDate: issueDate.toISOString(),
        project: project.trim() || undefined,
        clientLocation: clientLocation.trim() || undefined,
        dueDate: dueDate ? dueDate.toISOString() : undefined,
        items,
        discount: appliedDiscount || undefined,
      });
      refreshProfile();
      void queryClient.invalidateQueries({ queryKey: ['service-invoices', 'company'] });
      void queryClient.invalidateQueries({ queryKey: ['company-clients'] });
      setIssued(response?.invoice ?? null);
      setSent(response?.sent);
      setIsSubmitting(false);
      sendSheetRef.current?.dismiss();
      setSendOpen(false);
      // The share sheet only opens from «مشاركة الفاتورة» (owner)
      successSheetRef.current?.present();
    } catch (error) {
      setIsSubmitting(false);
      if (handleSubscriptionRequired(error, router)) return;
      showAlert(
        'فشل انشاء الفاتورة',
        getApiErrorMessage(error, 'حدث خطأ، حاول مرة أخرى'),
        [{ text: 'حسناً' }],
      );
    }
  };

  const handleSubmit = () => {
    const { phone, email } = outsideContact();
    // A client outside the app: email / SMS / both / just create
    if (isOutsideClient(client) && (phone || email)) {
      Keyboard.dismiss();
      setSendOpen(true);
      sendSheetRef.current?.present();
      return;
    }
    void submit();
  };

  const shareIssued = async () => {
    if (!issued || isSharing) return;
    setIsSharing(true);
    try {
      await sharePdf(clientInvoiceHtml(issued), `فاتورة-${issued.invoiceNo}.pdf`, PAGE.short);
    } catch {
      showAlert('خطأ', 'تعذر مشاركة الفاتورة. يرجى المحاولة لاحقاً');
    } finally {
      setIsSharing(false);
    }
  };

  const handleReset = () => {
    successSheetRef.current?.dismiss();
    setStep(1);
    setClient(null);
    setBilledName('');
    setContact('');
    setRequestId(null);
    setTitle('');
    setWarrantyMonths('');
    setIssueDate(new Date());
    setProject('');
    setClientLocation('');
    setDueDate(null);
    setItems([]);
    setDiscount(0);
    setIssued(null);
    setSent(undefined);
  };

  const primaryAction = () => {
    if (step === 1) setStep(2);
    else if (step === 2) setStep(3);
    else handleSubmit();
  };

  const via = sent
    ? (['email', 'sms'] as const).filter((k) => sent[k] === 'sent').map((k) => VIA[k])
    : [];
  const outside = isOutsideClient(client);
  const successTitle =
    outside && via.length === 0
      ? 'تم انشاء الفاتورة بنجاح!'
      : 'تم انشاء وارسال الفاتورة بنجاح!';
  const successDescription = outside
    ? via.length
      ? `تم ارسال فاتورة ${title.trim()} الى “${billedName.trim()}” عبر ${via.join(' و')}`
      : `يمكنك مشاركة فاتورة ${title.trim()} مع “${billedName.trim()}”`
    : `تم ارسال فاتورة ${title.trim()} الى “${billedName.trim()}”`;

  return {
    // Wizard navigation
    step,
    headerTitle: step === 3 ? 'مراجعة الفاتورة' : 'اصدار فاتورة',
    ctaLabel:
      step === 1
        ? 'متابعة للبنود'
        : step === 2
          ? 'مراجعة وارسال'
          : 'ارسال الفاتورة',
    isCtaDisabled,
    goBack: () => router.back(),
    goToPreviousStep: () => setStep((step - 1) as WizardStep),
    primaryAction,
    // Step 1: the client
    client,
    pickCandidate,
    addCandidate,
    addingId,
    pickExternal,
    openExternalSheet: () => externalSheetRef.current?.present(),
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
    openRequestSheet: () => requestSheetRef.current?.present(),
    toast,
    dismissToast: () => setToast(null),
    // Step 1 fields
    invoiceNo,
    title,
    setTitle,
    warrantyMonths,
    setWarrantyMonths,
    issueDate,
    // A due date before the new issue date is dropped
    setIssueDate: (date: Date) => {
      setIssueDate(date);
      setDueDate((due) => (due && due < date ? null : due));
    },
    project,
    setProject,
    clientLocation,
    setClientLocation,
    dueDate,
    setDueDate,
    // Step 2 items & totals
    items,
    addItem,
    removeItem,
    openAddItemSheet: () => itemSheetRef.current?.present(),
    openDiscountSheet: () => discountSheetRef.current?.present(),
    applyDiscount,
    subtotal,
    appliedDiscount,
    total,
    // Step 3 receipt data
    companyName: displayName,
    logoUrl: avatarUrl,
    companySpecialty: activeIdentity?.companyData?.specialty ?? null,
    // Sending to an outside client
    sendOpen,
    sendContact: outsideContact(),
    submitWith: submit,
    isSubmitting,
    // Sheets
    successSheetRef,
    itemSheetRef,
    discountSheetRef,
    externalSheetRef,
    requestSheetRef,
    sendSheetRef,
    viewInvoices: () => {
      successSheetRef.current?.dismiss();
      router.push('/(company)/company-service-invoices');
    },
    resetAndDismiss: handleReset,
    shareIssued,
    isSharing,
    canShare: !!issued,
    // Success copy
    successTitle,
    successDescription,
    successNote: deliveryNote(sent),
  };
}
