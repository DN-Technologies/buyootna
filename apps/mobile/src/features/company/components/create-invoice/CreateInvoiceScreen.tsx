import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AddItemSheet from '@/features/company/components/invoice/AddItemSheet';
import DiscountSheet from '@/features/company/components/invoice/DiscountSheet';
import InvoiceGeneralDataStep from '@/features/company/components/invoice/InvoiceGeneralDataStep';
import InvoiceItemsStep from '@/features/company/components/invoice/InvoiceItemsStep';
import InvoiceProgressBar from '@/features/company/components/invoice/InvoiceProgressBar';
import InvoiceReceipt from '@/features/company/components/invoice/InvoiceReceipt';
import RequestLinkSheet from '@/features/company/components/invoice/RequestLinkSheet';
import SendOptionsSheet from '@/features/company/components/invoice/SendOptionsSheet';
import ExternalClientSheet from '@/features/company-clients/components/ExternalClientSheet';
import UndoToast from '@/shared/components/ui/UndoToast';
import { t } from '@/shared/i18n';

import CompanyFormHeader from '../CompanyFormHeader';
import CompanySubmitButton from '../CompanySubmitButton';
import CompanySuccessSheet from '../CompanySuccessSheet';
import { useCreateInvoice } from './useCreateInvoice';

export default function CreateInvoiceScreen() {
  const wizard = useCreateInvoice();

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        {/* --- Header --- */}
        <CompanyFormHeader
          onBack={wizard.step === 1 ? wizard.goBack : wizard.goToPreviousStep}
          title={wizard.headerTitle}
        />

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          className="flex-1"
        >
          <View className="gap-5 px-4 pb-6 pt-3">
            {wizard.step < 3 && (
              <InvoiceProgressBar step={wizard.step} />
            )}

            {wizard.step === 1 && (
              <InvoiceGeneralDataStep
                client={wizard.client}
                onPickCandidate={wizard.pickCandidate}
                onAddCandidate={wizard.addCandidate}
                addingId={wizard.addingId}
                onOpenExternal={wizard.openExternalSheet}
                contact={wizard.contact}
                onChangeContact={wizard.setContact}
                contactError={wizard.contactError}
                billedName={wizard.billedName}
                onChangeBilledName={wizard.setBilledName}
                linkable={wizard.linkable}
                linkedRequest={wizard.linkedRequest}
                onChangeRequest={wizard.openRequestSheet}
                invoiceNo={wizard.invoiceNo}
                title={wizard.title}
                onChangeTitle={wizard.setTitle}
                warrantyMonths={wizard.warrantyMonths}
                onChangeWarrantyMonths={wizard.setWarrantyMonths}
                issueDate={wizard.issueDate}
                onChangeIssueDate={wizard.setIssueDate}
                project={wizard.project}
                onChangeProject={wizard.setProject}
                clientLocation={wizard.clientLocation}
                onChangeClientLocation={wizard.setClientLocation}
                dueDate={wizard.dueDate}
                onChangeDueDate={wizard.setDueDate}
              />
            )}

            {wizard.step === 2 && (
              <InvoiceItemsStep
                items={wizard.items}
                onRemoveItem={wizard.removeItem}
                onOpenAddItemSheet={wizard.openAddItemSheet}
                onOpenDiscountSheet={wizard.openDiscountSheet}
                subtotal={wizard.subtotal}
                appliedDiscount={wizard.appliedDiscount}
                total={wizard.total}
              />
            )}

            {wizard.step === 3 && (
              <InvoiceReceipt
                invoiceNo={wizard.invoiceNo}
                clientName={wizard.billedName}
                title={wizard.title}
                issueDate={wizard.issueDate}
                items={wizard.items}
                appliedDiscount={wizard.appliedDiscount}
                total={wizard.total}
                companyName={wizard.companyName}
                logoUrl={wizard.logoUrl}
                companySpecialty={wizard.companySpecialty}
                warrantyMonths={wizard.warrantyMonths}
              />
            )}
          </View>
        </ScrollView>

        {/* --- Fixed bottom CTA --- */}
        <View className="px-4 pb-8 pt-3">
          <CompanySubmitButton
            label={wizard.ctaLabel}
            disabled={wizard.isCtaDisabled}
            onPress={wizard.primaryAction}
          />
        </View>
      </KeyboardAvoidingView>

      {/* --- Client outside the app, the linked request, how it's sent --- */}
      <ExternalClientSheet ref={wizard.externalSheetRef} onSubmit={wizard.pickExternal} />
      <RequestLinkSheet
        ref={wizard.requestSheetRef}
        requests={wizard.linkableRequests}
        selectedId={wizard.requestId}
        onSelect={wizard.setLinkedRequest}
      />
      <SendOptionsSheet
        ref={wizard.sendSheetRef}
        open={wizard.sendOpen}
        phone={wizard.sendContact.phone}
        email={wizard.sendContact.email}
        sending={wizard.isSubmitting}
        onSend={(send) => void wizard.submitWith(send)}
      />

      {/* --- Add item bottom sheet --- */}
      <AddItemSheet ref={wizard.itemSheetRef} onAdd={wizard.addItem} />

      {/* --- Discount bottom sheet --- */}
      <DiscountSheet ref={wizard.discountSheetRef} onApply={wizard.applyDiscount} />

      {/* --- Success bottom sheet --- */}
      <CompanySuccessSheet
        ref={wizard.successSheetRef}
        title={wizard.successTitle}
        description={wizard.successDescription}
        note={wizard.successNote}
        primaryLabel={t('companyApp.invoice.viewAll')}
        onPrimary={wizard.viewInvoices}
        secondaryLabel={t('companyApp.invoice.createAnother')}
        onSecondary={wizard.resetAndDismiss}
        tertiaryLabel={wizard.canShare ? t('companyApp.invoice.share') : undefined}
        onTertiary={wizard.shareIssued}
        tertiaryLoading={wizard.isSharing}
      />

      {/* «+» in the client list: added, with «تراجع» */}
      <UndoToast
        testID="invoice-client-toast"
        visible={!!wizard.toast}
        message={wizard.toast?.message ?? ''}
        onUndo={() => {
          wizard.toast?.undo();
          wizard.dismissToast();
        }}
        onDismiss={wizard.dismissToast}
      />
    </SafeAreaView>
  );
}
