import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { handleSubscriptionRequired } from '@/features/company/utils/subscriptionRequired';
import { companyService } from '@/shared/api/company.service';
import type { ServiceInvoice } from '@/shared/api/serviceInvoices.service';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { clientInvoiceHtml } from '@/shared/utils/invoicePdf/clientInvoice';
import { PAGE } from '@/shared/utils/invoicePdf/kit';
import { sharePdf } from '@/shared/utils/savePdfToDevice';
import { invoiceFileName } from '@/shared/utils/serviceInvoicePdf';

import { type SendResult, successCopy } from './invoiceSuccess';
import { type InvoiceClientParams, useInvoiceClient } from './useInvoiceClient';
import { useInvoiceDetails } from './useInvoiceDetails';
import { useInvoiceItems } from './useInvoiceItems';

export { deliveryNote } from './invoiceSuccess';

type WizardStep = 1 | 2 | 3;

const STEP_CTA: Record<WizardStep, string> = {
  1: t('companyApp.invoice.toItems'),
  2: t('companyApp.invoice.reviewSend'),
  3: t('companyApp.invoice.send'),
};

/**
 * اصدار فاتورة's three-step wizard: بيانات عامة → بنود الفاتورة →
 * مراجعة الفاتورة (Figma 10981-11064). The client is picked from «قائمة
 * العملاء» / the people it dealt with (it reaches them in the app, with or
 * without a request), or typed as a client outside the app, who can get
 * the private link by email / SMS. Each step's state lives in its own hook
 * (useInvoiceClient, useInvoiceDetails, useInvoiceItems); this one runs the
 * steps, sending and the success sheet.
 */
export function useCreateInvoice() {
  const router = useRouter();
  const { displayName, avatarUrl, activeIdentity } = useIdentity();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<InvoiceClientParams>();

  const successSheetRef = useRef<BottomSheetModal>(null);
  const itemSheetRef = useRef<BottomSheetModal>(null);
  const discountSheetRef = useRef<BottomSheetModal>(null);
  const externalSheetRef = useRef<BottomSheetModal>(null);
  const requestSheetRef = useRef<BottomSheetModal>(null);
  const sendSheetRef = useRef<BottomSheetModal>(null);

  const who = useInvoiceClient(params, activeIdentity?.id, externalSheetRef);
  const details = useInvoiceDetails();
  const lines = useInvoiceItems();

  const [step, setStep] = useState<WizardStep>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [issued, setIssued] = useState<ServiceInvoice | null>(null);
  const [sent, setSent] = useState<SendResult>();
  const [isSharing, setIsSharing] = useState(false);

  const isCtaDisabled =
    (step === 1 && !(who.isValid && details.isValid)) ||
    (step === 2 && lines.items.length === 0) ||
    isSubmitting;

  const submit = async (send?: { email?: boolean; sms?: boolean }) => {
    if (isSubmitting || !who.client) return;
    // The keyboard closes as the button is pressed: what follows (the
    // success sheet, an error, the subscription prompt) opened under it (QA)
    Keyboard.dismiss();
    setIsSubmitting(true);
    try {
      const response = await companyService.createInvoice({
        ...who.recipient(),
        clientName: who.billedName.trim(),
        requestId: who.requestId ?? undefined,
        send: send && (send.email || send.sms) ? send : undefined,
        ...details.payload(),
        items: lines.items,
        discount: lines.appliedDiscount || undefined,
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
        t('companyApp.invoice.createFailed'),
        getApiErrorMessage(error, t('companyApp.errorTryAgain')),
        [{ text: t('common.ok') }],
      );
    }
  };

  // A client outside the app with a contact first picks email / SMS /
  // both / just create
  const handleSubmit = () => {
    const { phone, email } = who.outsideContact();
    if (who.isOutside && (phone || email)) {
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
      await sharePdf(clientInvoiceHtml(issued), invoiceFileName(issued.invoiceNo), PAGE.short);
    } catch {
      showAlert(t('common.error'), t('companyApp.invoice.shareFailed'));
    } finally {
      setIsSharing(false);
    }
  };

  const handleReset = () => {
    successSheetRef.current?.dismiss();
    setStep(1);
    who.reset();
    details.reset();
    lines.reset();
    setIssued(null);
    setSent(undefined);
  };

  const primaryAction = () => {
    if (step === 1) setStep(2);
    else if (step === 2) setStep(3);
    else handleSubmit();
  };

  return {
    // Wizard navigation
    step,
    headerTitle: step === 3 ? t('companyApp.invoice.review') : t('companyApp.issueInvoice'),
    ctaLabel: STEP_CTA[step],
    isCtaDisabled,
    goBack: () => router.back(),
    goToPreviousStep: () => setStep((step - 1) as WizardStep),
    primaryAction,
    // Step 1: the client
    client: who.client,
    pickCandidate: who.pickCandidate,
    addCandidate: who.addCandidate,
    addingId: who.addingId,
    pickExternal: who.pickExternal,
    openExternalSheet: () => externalSheetRef.current?.present(),
    billedName: who.billedName,
    setBilledName: who.setBilledName,
    contact: who.contact,
    setContact: who.setContact,
    contactError: who.contactError,
    linkable: who.linkable,
    linkableRequests: who.linkableRequests,
    linkedRequest: who.linkedRequest,
    requestId: who.requestId,
    setLinkedRequest: who.setLinkedRequest,
    openRequestSheet: () => requestSheetRef.current?.present(),
    toast: who.toast,
    dismissToast: who.dismissToast,
    // Step 1 fields
    invoiceNo: details.invoiceNo,
    title: details.title,
    setTitle: details.setTitle,
    warrantyMonths: details.warrantyMonths,
    setWarrantyMonths: details.setWarrantyMonths,
    issueDate: details.issueDate,
    setIssueDate: details.setIssueDate,
    project: details.project,
    setProject: details.setProject,
    clientLocation: details.clientLocation,
    setClientLocation: details.setClientLocation,
    dueDate: details.dueDate,
    setDueDate: details.setDueDate,
    // Step 2 items & totals
    items: lines.items,
    addItem: lines.addItem,
    removeItem: lines.removeItem,
    openAddItemSheet: () => itemSheetRef.current?.present(),
    openDiscountSheet: () => discountSheetRef.current?.present(),
    applyDiscount: lines.applyDiscount,
    subtotal: lines.subtotal,
    appliedDiscount: lines.appliedDiscount,
    total: lines.total,
    // Step 3 receipt data
    companyName: displayName,
    logoUrl: avatarUrl,
    companySpecialty: activeIdentity?.companyData?.specialty ?? null,
    // Sending to an outside client
    sendOpen,
    sendContact: who.outsideContact(),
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
    ...successCopy({
      outside: who.isOutside,
      sent,
      title: details.title,
      billedName: who.billedName,
    }),
  };
}
