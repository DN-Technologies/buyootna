import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { CalendarIcon } from '@/assets/icons/company-add';
import type { ClientCandidate } from '@/shared/api/companyClients.service';
import type { InvoiceableClient } from '@/shared/api/serviceInvoices.service';
import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { CONTENT_TEXT, INPUT_ALIGN, INPUT_ALIGN_CLASS, TEXT_DIR } from '@/shared/utils/rtlText';

import FieldLabel from './FieldLabel';
import type { InvoiceClient } from './invoiceClient';
import InvoiceClientField from './InvoiceClientField';
import InvoiceToCard from './InvoiceToCard';

const inputClassName =
  `h-[46px] w-full rounded-[8px] border border-[#ECECEC] bg-white px-3 ${INPUT_ALIGN_CLASS} font-cairo text-[14px] text-[#111111]`;

const formatKwDate = (date: Date) =>
  latinDigits(date.toLocaleDateString('ar-KW-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }));

interface InvoiceGeneralDataStepProps {
  client: InvoiceClient | null;
  onPickCandidate: (c: ClientCandidate) => void;
  onAddCandidate: (c: ClientCandidate) => void;
  addingId: string | null;
  onOpenExternal: () => void;
  // An outside client's «رقم الهاتف أو البريد الالكتروني»
  contact: string;
  onChangeContact: (value: string) => void;
  contactError: string | null;
  // «الاسم في الفاتورة»
  billedName: string;
  onChangeBilledName: (value: string) => void;
  linkable: boolean;
  linkedRequest: InvoiceableClient | null;
  onChangeRequest: () => void;
  invoiceNo: string;
  title: string;
  onChangeTitle: (value: string) => void;
  warrantyMonths: string;
  onChangeWarrantyMonths: (value: string) => void;
  issueDate: Date;
  onChangeIssueDate: (date: Date) => void;
  // Optional, shown on the invoice PDF (the BUYOOTNA IVC1 design)
  project: string;
  onChangeProject: (value: string) => void;
  clientLocation: string;
  onChangeClientLocation: (value: string) => void;
  dueDate: Date | null;
  onChangeDueDate: (date: Date | null) => void;
}

/**
 * Step 1, "بيانات عامة" (Figma 11057-13559 / 11064-14357): «العميل» picks
 * from «قائمة العملاء» and the people the company dealt with, or adds a
 * client outside the app; «الفاتورة إلى» shows who it's for and the linked
 * request; «الاسم في الفاتورة» is the name printed on it.
 */
export default function InvoiceGeneralDataStep({
  client,
  onPickCandidate,
  onAddCandidate,
  addingId,
  onOpenExternal,
  contact,
  onChangeContact,
  contactError,
  billedName,
  onChangeBilledName,
  linkable,
  linkedRequest,
  onChangeRequest,
  invoiceNo,
  title,
  onChangeTitle,
  warrantyMonths,
  onChangeWarrantyMonths,
  issueDate,
  onChangeIssueDate,
  project,
  onChangeProject,
  clientLocation,
  onChangeClientLocation,
  dueDate,
  onChangeDueDate,
}: InvoiceGeneralDataStepProps) {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDuePicker, setShowDuePicker] = useState(false);

  return (
    <View className="gap-[14px]">
      <Text
        className="font-cairo-semibold text-[16px] leading-[20px] text-black"
        style={TEXT_DIR}
      >
        {t('companyApp.invoice.general')}
      </Text>

      <View className="gap-5">
        <View className="gap-2">
          <InvoiceClientField
            selectedName={client?.name ?? null}
            onPick={onPickCandidate}
            onAdd={onAddCandidate}
            addingId={addingId}
            onExternal={onOpenExternal}
          />
        </View>

        {client?.kind === 'external' && (
          <View className="gap-1.5">
            <FieldLabel text={t('companyApp.invoice.contact')} />
            <TextInput
              testID="invoice-client-contact"
              value={contact}
              onChangeText={(text) => onChangeContact(latinDigits(text))}
              placeholder={t('companyApp.invoice.contact')}
              placeholderTextColor="#979797"
              keyboardType="email-address"
              autoCapitalize="none"
              className={inputClassName}
              style={CONTENT_TEXT}
            />
            {contactError ? (
              <Text className="font-cairo text-[12px] text-[#EF4444]">{contactError}</Text>
            ) : null}
          </View>
        )}

        {client && (
          <InvoiceToCard
            client={client}
            linkable={linkable}
            request={linkedRequest}
            onChangeRequest={onChangeRequest}
          />
        )}

        <View className="gap-1.5">
          <FieldLabel text={t('companyApp.invoice.billedName')} />
          <TextInput
            testID="invoice-billed-name"
            value={billedName}
            onChangeText={(text) => onChangeBilledName(latinDigits(text))}
            placeholder={t('companyApp.invoice.billedName')}
            placeholderTextColor="#979797"
            maxLength={100}
            className={inputClassName}
            style={CONTENT_TEXT}
          />
        </View>

        <View className="gap-1.5">
          <FieldLabel text={t('companyApp.invoice.number')} />
          {/* Locked: the server gives the final number */}
          <View className="h-[46px] w-full flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-white px-3">
            <TextInput
              value={invoiceNo}
              editable={false}
              className={`h-full flex-1 ${INPUT_ALIGN_CLASS} font-cairo text-[14px] text-[#979797]`}
              style={{ writingDirection: 'ltr', textAlign: INPUT_ALIGN }}
            />
            <Feather name="lock" size={16} color="#6B6A6A" />
          </View>
        </View>

        <View className="gap-1.5">
          <FieldLabel text={t('companyApp.invoice.title')} />
          <TextInput
            value={title}
            onChangeText={(text) => onChangeTitle(latinDigits(text))}
            placeholder={t('companyApp.invoice.titlePlaceholder')}
            placeholderTextColor="#979797"
            className={inputClassName}
            style={CONTENT_TEXT}
          />
        </View>

        <View className="gap-1.5">
          <FieldLabel text={t('companyApp.invoice.warranty')} required={false} />
          <TextInput
            value={warrantyMonths}
            onChangeText={(text) => (onChangeWarrantyMonths)(latinDigits(text))}
            placeholder={t('companyApp.invoice.warrantyPlaceholder')}
            placeholderTextColor="#979797"
            keyboardType="number-pad"
            className={inputClassName}
            style={CONTENT_TEXT}
          />
        </View>

        <View className="gap-1.5">
          <FieldLabel text={t('companyApp.invoice.issued')} />
          {/* The date on the right, the calendar on the left */}
          <TouchableOpacity
            testID="invoice-issue-date"
            activeOpacity={0.7}
            onPress={() => setShowDatePicker(!showDatePicker)}
            className="h-[46px] w-full flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-white px-3"
          >
            <Text
              className="flex-1 font-cairo text-[14px] text-[#111111]"
              style={TEXT_DIR}
            >
              {formatKwDate(issueDate)}
            </Text>
            <CalendarIcon />
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={issueDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'compact' : 'default'}
              onChange={(_event, selectedDate) => {
                if (selectedDate) onChangeIssueDate(selectedDate);
                if (Platform.OS === 'android') setShowDatePicker(false);
              }}
            />
          )}
        </View>

        <View className="gap-1.5">
          <FieldLabel text={t('companyApp.invoice.project')} required={false} />
          <TextInput
            testID="invoice-project"
            value={project}
            onChangeText={(text) => onChangeProject(latinDigits(text))}
            placeholder={t('companyApp.invoice.projectPlaceholder')}
            placeholderTextColor="#979797"
            maxLength={100}
            className={inputClassName}
            style={CONTENT_TEXT}
          />
        </View>

        <View className="gap-1.5">
          <FieldLabel text={t('companyApp.invoice.clientLocation')} required={false} />
          <TextInput
            testID="invoice-client-location"
            value={clientLocation}
            onChangeText={(text) => onChangeClientLocation(latinDigits(text))}
            placeholder={t('companyApp.invoice.locationPlaceholder')}
            placeholderTextColor="#979797"
            maxLength={100}
            className={inputClassName}
            style={CONTENT_TEXT}
          />
        </View>

        <View className="gap-1.5">
          <FieldLabel text={t('companyApp.invoice.due')} required={false} />
          <TouchableOpacity
            testID="invoice-due-date"
            activeOpacity={0.7}
            onPress={() => setShowDuePicker(!showDuePicker)}
            className="h-[46px] w-full flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-white px-3"
          >
            <Text
              className={`flex-1 font-cairo text-[14px] ${dueDate ? 'text-[#111111]' : 'text-[#979797]'}`}
              style={TEXT_DIR}
            >
              {dueDate ? formatKwDate(dueDate) : t('companyApp.invoice.pickDue')}
            </Text>
            <CalendarIcon />
          </TouchableOpacity>
          {dueDate ? (
            <TouchableOpacity
              testID="invoice-due-date-clear"
              onPress={() => {
                onChangeDueDate(null);
                setShowDuePicker(false);
              }}
              hitSlop={8}
            >
              <Text className="font-cairo text-[12px] text-[#15304D]" style={TEXT_DIR}>
                {t('companyApp.invoice.removeDue')}
              </Text>
            </TouchableOpacity>
          ) : null}
          {showDuePicker && (
            <DateTimePicker
              value={dueDate ?? issueDate}
              minimumDate={issueDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'compact' : 'default'}
              onChange={(_event, selectedDate) => {
                if (selectedDate) onChangeDueDate(selectedDate);
                if (Platform.OS === 'android') setShowDuePicker(false);
              }}
            />
          )}
        </View>
      </View>
    </View>
  );
}
