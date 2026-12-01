import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { CalendarIcon } from '@/assets/icons/company-add';
import type { InvoiceableClient } from '@/shared/api/serviceInvoices.service';
import { latinDigits } from '@/shared/utils/latinDigits';

import FieldLabel from './FieldLabel';

const inputClassName =
  // eslint-disable-next-line no-restricted-syntax -- rtl-ok: styles TextInputs (inputs are not swapped)
  'h-[46px] w-full rounded-[8px] border border-[#ECECEC] bg-white px-3 text-right font-cairo text-[14px] text-[#111111]';

const formatKwDate = (date: Date) =>
  latinDigits(date.toLocaleDateString('ar-KW-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }));

interface InvoiceGeneralDataStepProps {
  clientName: string;
  onChangeClientName: (value: string) => void;
  // The accepted request the invoice is for (its client gets the invoice)
  requestId: string | null;
  onSelectClient: (client: InvoiceableClient | null) => void;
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
 * Step 1, "بيانات عامة" (Figma 4410:167377). The client is picked from the
 * search pill above the progress bar, or typed here for someone outside
 * the app; typing over a picked client unlinks it from its request.
 */
export default function InvoiceGeneralDataStep({
  clientName,
  onChangeClientName,
  requestId,
  onSelectClient,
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

  const handleClientNameChange = (value: string) => {
    if (requestId) onSelectClient(null);
    onChangeClientName(value);
  };

  return (
    <View className="gap-[14px]">
      <Text
        className="font-cairo-semibold text-[16px] leading-[20px] text-black"
        style={{ writingDirection: 'rtl' }}
      >
        بيانات عامة
      </Text>

      <View className="gap-5">
        <View className="gap-1.5">
          <FieldLabel text="العميل" />
          <TextInput
            testID="invoice-client-name"
            value={clientName}
            onChangeText={(text) => handleClientNameChange(latinDigits(text))}
            placeholder="اسم العميل"
            placeholderTextColor="#979797"
            className={inputClassName}
            style={{ writingDirection: 'rtl' }}
          />
          {!requestId && !!clientName.trim() && (
            <Text
              className="font-cairo text-[11px] text-[#B97500]"
              style={{ writingDirection: 'rtl' }}
            >
              لن تصل الفاتورة لحساب العميل في التطبيق
            </Text>
          )}
        </View>

        <View className="gap-1.5">
          <FieldLabel text="رقم الفاتورة" />
          <TextInput
            value={invoiceNo}
            editable={false}
            className={`${inputClassName} text-[#979797]`}
            style={{ writingDirection: 'ltr' }}
          />
        </View>

        <View className="gap-1.5">
          <FieldLabel text="عنوان الفاتورة" />
          <TextInput
            value={title}
            onChangeText={(text) => onChangeTitle(latinDigits(text))}
            placeholder="اكتب عنوان للفاتورة حسب ما تم عمله"
            placeholderTextColor="#979797"
            className={inputClassName}
            style={{ writingDirection: 'rtl' }}
          />
        </View>

        <View className="gap-1.5">
          <FieldLabel text="كفالة الخدمة (ضمان)" required={false} />
          <TextInput
            value={warrantyMonths}
            onChangeText={(text) => (onChangeWarrantyMonths)(latinDigits(text))}
            placeholder="اكتب فترة بالشهور"
            placeholderTextColor="#979797"
            keyboardType="number-pad"
            className={inputClassName}
            style={{ writingDirection: 'rtl' }}
          />
        </View>

        <View className="gap-1.5">
          <FieldLabel text="تاريخ الاصدار" />
          {/* The date on the right, the calendar on the left */}
          <TouchableOpacity
            testID="invoice-issue-date"
            activeOpacity={0.7}
            onPress={() => setShowDatePicker(!showDatePicker)}
            className="h-[46px] w-full flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-white px-3"
          >
            <Text
              className="flex-1 font-cairo text-[14px] text-[#111111]"
              style={{ writingDirection: 'rtl' }}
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
          <FieldLabel text="المشروع" required={false} />
          <TextInput
            testID="invoice-project"
            value={project}
            onChangeText={(text) => onChangeProject(latinDigits(text))}
            placeholder="مثال: فيلا سكنية خاصة"
            placeholderTextColor="#979797"
            maxLength={100}
            className={inputClassName}
            style={{ writingDirection: 'rtl' }}
          />
        </View>

        <View className="gap-1.5">
          <FieldLabel text="موقع العميل" required={false} />
          <TextInput
            testID="invoice-client-location"
            value={clientLocation}
            onChangeText={(text) => onChangeClientLocation(latinDigits(text))}
            placeholder="مثال: السالمية، الكويت"
            placeholderTextColor="#979797"
            maxLength={100}
            className={inputClassName}
            style={{ writingDirection: 'rtl' }}
          />
        </View>

        <View className="gap-1.5">
          <FieldLabel text="تاريخ الاستحقاق" required={false} />
          <TouchableOpacity
            testID="invoice-due-date"
            activeOpacity={0.7}
            onPress={() => setShowDuePicker(!showDuePicker)}
            className="h-[46px] w-full flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-white px-3"
          >
            <Text
              className={`flex-1 font-cairo text-[14px] ${dueDate ? 'text-[#111111]' : 'text-[#979797]'}`}
              style={{ writingDirection: 'rtl' }}
            >
              {dueDate ? formatKwDate(dueDate) : 'اختر تاريخ الاستحقاق'}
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
              <Text className="font-cairo text-[12px] text-[#15304D]" style={{ writingDirection: 'rtl' }}>
                إزالة تاريخ الاستحقاق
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
