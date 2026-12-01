import { Feather } from '@expo/vector-icons';
import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CalendarClockIcon, FileUploadDropzoneIcon } from '@/assets/icons/more';
import SelectionBottomSheet from '@/shared/components/feedback/SelectionBottomSheet';
import { SPECIALTIES } from '@/shared/data/serviceCatalog';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { uploadFormatsHint } from '@/shared/utils/uploadHint';

import ExpiryDatePicker from './ExpiryDatePicker';
import {
  formatExpiryDate,
  LICENSE_NUMBER_MAX,
  licenseNumberInput,
  licenseNumberLengthError,
} from './format';
import OfficeActivities, { joinActivities, toggleActivity } from './OfficeActivities';
import { pickLicenseFile } from './pickLicense';
import { LockedSpecialty, useRegisteredSpecialty } from './RegisteredSpecialty';
import { LicenseFile, verificationService } from './verification.service';
import {
  renderSheetBackdrop,
  SHEET_BACKGROUND,
  SHEET_HANDLE,
  SheetHeader,
} from './VerificationParts';
import { latinDigits } from '@/shared/utils/latinDigits';

// «صورة الرخصة»: from the photo library, the camera or Files (pickLicense)
export { pickLicenseFile };

function FieldLabel({ text, required }: { text: string; required?: boolean }) {
  return (
    <View testID={`field-label-${text}`} className="w-full flex-row items-center">
      <Text className="font-cairo-medium text-[14px] leading-[21px] text-[#111111]">
        {text}
      </Text>
      {required ? (
        <Text
          testID="required-mark"
          className="font-cairo-medium text-[14px] leading-[21px] text-[#D12121]"
        >
          *
        </Text>
      ) : null}
    </View>
  );
}

/** «الصورة»: the dashed drop zone, or the picked file. */
export function LicenseDropzone({
  file,
  onPick,
}: {
  file: LicenseFile | null;
  onPick: () => void;
}) {
  return (
    <TouchableOpacity
      testID="verification-license-file"
      activeOpacity={0.7}
      onPress={onPick}
      className="w-full items-center justify-center rounded-[4px] border border-dashed border-[#D7D7D7] bg-white px-6 py-4"
    >
      {file ? (
        <View className="items-center gap-1">
          <Feather name="check-circle" size={28} color="#018B1B" />
          <Text
            numberOfLines={1}
            className="text-center font-cairo-bold text-[14px] text-[#111111]"
          >
            {file.name || 'license'}
          </Text>
          <Text className="font-cairo-medium text-[12px] text-[#15304D]">
            اضغط لتغيير الملف
          </Text>
        </View>
      ) : (
        <View className="w-full items-center gap-2">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F5F7F9]">
            <FileUploadDropzoneIcon size={24} color="#15304D" />
          </View>
          <Text className="text-center font-cairo-medium text-[14px] leading-[21px] text-[#111111]">
            <Text className="font-cairo-bold text-[#15304D]">اضغط هنا</Text>{' '}
            لرفع صورة
          </Text>
          <Text className="w-full text-center font-cairo-medium text-[12px] leading-[18px] text-[#6B6A6A]" style={{ writingDirection: 'rtl' }}>
            {uploadFormatsHint('JPG, PNG, PDF')}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const INPUT =
  'h-[46px] w-full flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-white px-3';

interface Props {
  identityId?: string;
  // Sent: the parent refreshes and shows «تم إرسال طلبك بنجاح»
  onSent: () => void;
}

/** «تقديم طلب توثيق» (Figma 10305:136105). */
const SubmitVerificationSheet = forwardRef<BottomSheetModal, Props>(
  ({ identityId, onSent }, ref) => {
    const sheetRef = useRef<BottomSheetModal>(null);
    useImperativeHandle(ref, () => sheetRef.current as BottomSheetModal);
    const activitySheetRef = useRef<BottomSheetModal>(null);
    const { bottom, top } = useSafeAreaInsets();

    const [activity, setActivity] = useState('');
    // An office ticks its activities instead (QA)
    const isOffice = useAuthStore((s) => s.activeIdentity?.type === 'OFFICE');
    const [officeActivities, setOfficeActivities] = useState<string[]>([]);
    // The registered specialty is what gets verified: shown fixed
    const specialty = useRegisteredSpecialty();
    const [licenseNumber, setLicenseNumber] = useState('');
    // The 5–10 digits message shows once the field was left or sent
    const [licenseTouched, setLicenseTouched] = useState(false);
    const licenseError = licenseTouched ? licenseNumberLengthError(licenseNumber) : null;
    const [expiry, setExpiry] = useState('');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [expiryDate, setExpiryDate] = useState<Date | null>(null);
    const [file, setFile] = useState<LicenseFile | null>(null);
    const [isSending, setIsSending] = useState(false);

    const reset = () => {
      setActivity('');
      setOfficeActivities([]);
      setLicenseNumber('');
      setLicenseTouched(false);
      setExpiry('');
      setExpiryDate(null);
      setShowDatePicker(false);
      setFile(null);
    };

    const pick = async () => {
      const picked = await pickLicenseFile();
      if (picked) setFile(picked);
    };

    const send = async () => {
      if (!identityId || isSending) return;
      if (isOffice && officeActivities.length === 0) {
        showAlert('تنبيه', 'اختر نشاط المكتب');
        return;
      }
      if (!licenseNumber.trim()) {
        showAlert('تنبيه', 'رقم الرخصة مطلوب');
        return;
      }
      // 5 to 10 digits (owner): shown under the field
      if (licenseNumberLengthError(licenseNumber)) {
        setLicenseTouched(true);
        return;
      }
      if (!file) {
        showAlert('تنبيه', 'صورة الرخصة مطلوبة');
        return;
      }
      setIsSending(true);
      try {
        await verificationService.submit(identityId, {
          licenseNumber: licenseNumber.trim(),
          licenseActivity: isOffice
            ? joinActivities(officeActivities)
            : (specialty ?? (activity || undefined)),
          licenseExpiry: expiry || undefined,
          file,
        });
        sheetRef.current?.dismiss();
        reset();
        onSent();
      } catch (error) {
        showAlert('خطأ', getApiErrorMessage(error, 'تعذر إرسال الطلب'));
      } finally {
        setIsSending(false);
      }
    };

    return (
      <>
        <BottomSheetModal
          ref={sheetRef}
          // Closed without sending (swipe, outside, ×): what was typed is
          // dropped, so it opens empty next time (QA)
          onDismiss={reset}
          enableDynamicSizing
          // Never above the status bar; taller content scrolls inside
          topInset={top}
          backdropComponent={renderSheetBackdrop}
          handleIndicatorStyle={SHEET_HANDLE}
          backgroundStyle={SHEET_BACKGROUND}
          keyboardBehavior="interactive"
          keyboardBlurBehavior="restore"
        >
          <BottomSheetScrollView keyboardShouldPersistTaps="handled">
            <View className="px-4">
              <SheetHeader
                title="تقديم طلب توثيق"
                onClose={() => sheetRef.current?.dismiss()}
              />
            </View>

            <View className="gap-4 px-4 pt-4">
              {/* An office: its activities, ticked. Otherwise التخصص
                  (registered, fixed) or, without one, النشاط */}
              {isOffice ? (
                <View className="w-full gap-2">
                  <FieldLabel text="النشاط" required />
                  <OfficeActivities
                    selected={officeActivities}
                    onToggle={(a) => setOfficeActivities((list) => toggleActivity(list, a))}
                  />
                </View>
              ) : specialty ? (
                <View className="w-full gap-3">
                  <FieldLabel text="التخصص" />
                  <LockedSpecialty specialty={specialty} />
                </View>
              ) : (
              <View className="w-full gap-3">
                <FieldLabel text="النشاط" />
                <TouchableOpacity
                  testID="verification-activity"
                  activeOpacity={0.7}
                  onPress={() => activitySheetRef.current?.present()}
                  className={INPUT}
                >
                  <Text
                    numberOfLines={1}
                    className={`flex-1 font-cairo-regular text-[14px] ${
                      activity ? 'text-[#111111]' : 'text-[#979797]'
                    }`}
                    style={{ writingDirection: 'rtl' }}
                  >
                    {activity || 'تشطيبات،بناء،ديكور،كهرباء'}
                  </Text>
                  <Feather name="chevron-down" size={18} color="#111111" />
                </TouchableOpacity>
              </View>
              )}

              {/* رقم الرخصة* */}
              <View className="w-full gap-3">
                <FieldLabel text="رقم الرخصة" required />
                <View className={INPUT}>
                  <BottomSheetTextInput
                    testID="verification-license-number"
                    value={licenseNumber}
                    onChangeText={(text) => ((text) => setLicenseNumber(licenseNumberInput(text)))(latinDigits(text))}
                    onBlur={() => setLicenseTouched(true)}
                    maxLength={LICENSE_NUMBER_MAX}
                    placeholder="6743963845"
                    placeholderTextColor="#979797"
                    keyboardType="number-pad"
                    style={{
                      flex: 1,
                      fontFamily: 'Cairo_400Regular',
                      fontSize: 14,
                      color: '#111111',
                      textAlign: 'right',
                      writingDirection: 'rtl',
                    }}
                  />
                </View>
                {licenseError ? (
                  <Text
                    testID="verification-license-number-error"
                    className="w-full font-cairo-medium text-[12px] text-[#D12121]"
                    style={{ writingDirection: 'rtl' }}
                  >
                    {licenseError}
                  </Text>
                ) : null}
              </View>

              {/* تاريخ انتهاء */}
              <View className="w-full gap-3">
                <FieldLabel text="تاريخ انتهاء" />
                <TouchableOpacity
                  testID="verification-expiry"
                  activeOpacity={0.7}
                  onPress={() => setShowDatePicker((open) => !open)}
                  className={INPUT}
                >
                  <Text
                    className={`flex-1 font-cairo-regular text-[14px] ${
                      expiry ? 'text-[#111111]' : 'text-[#979797]'
                    }`}
                    style={{ writingDirection: 'rtl' }}
                  >
                    {expiry || '15 ابريل 2027'}
                  </Text>
                  <CalendarClockIcon size={18} color="#111111" />
                </TouchableOpacity>
                {showDatePicker ? (
                  <ExpiryDatePicker
                    initial={expiryDate}
                    onChange={(date) => {
                      setExpiryDate(date);
                      setExpiry(formatExpiryDate(date));
                    }}
                    onClose={() => setShowDatePicker(false)}
                  />
                ) : null}
              </View>

              {/* الصورة: required (a request can't be sent without it), so
                  its * like «النشاط» and «رقم الرخصة» (QA) */}
              <View className="w-full gap-3">
                <FieldLabel text="الصورة" required />
                <View className="w-full gap-2">
                  <LicenseDropzone file={file} onPick={pick} />
                  <Text
                    className="w-full font-cairo-medium text-[12px] text-[#111111]"
                    style={{ writingDirection: 'rtl' }}
                  >
                    صورة الرخصة تؤهلك لتوثيق حسابك
                  </Text>
                </View>
              </View>
            </View>

            <View
              className="bg-white px-4 pt-7"
              style={{ paddingBottom: 16 + bottom }}
            >
              <TouchableOpacity
                testID="verification-submit"
                activeOpacity={0.8}
                disabled={isSending}
                onPress={send}
                className="h-12 w-full items-center justify-center rounded-[24px] bg-[#15304D]"
              >
                {isSending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="font-cairo-semibold text-[14px] leading-[21px] text-white">
                    ارسال الطلب
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </BottomSheetScrollView>
        </BottomSheetModal>

        <SelectionBottomSheet
          ref={activitySheetRef}
          title="اختر النشاط"
          options={SPECIALTIES}
          selectedValue={activity}
          onSelect={setActivity}
        />
      </>
    );
  },
);

SubmitVerificationSheet.displayName = 'SubmitVerificationSheet';

export default SubmitVerificationSheet;
