import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import DropdownField from '@/features/company/components/add-service/DropdownField';
import CompanyFormHeader from '@/features/company/components/CompanyFormHeader';
import CompanySuccessSheet from '@/features/company/components/CompanySuccessSheet';
import FieldLabel from '@/features/company/components/invoice/FieldLabel';
import { OFFICE_SERVICE_TYPES } from '@/shared/api/office.service';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { presentSheet } from '@/shared/utils/presentSheet';

import { showOfficeProfileAfterService } from './showOfficeProfile';
import {
  OFFICE_SERVICE_DESCRIPTION_MAX,
  useOfficeAddService,
} from './useOfficeAddService';

const RTL = { writingDirection: 'rtl' as const };
const PLACEHOLDER = 'اكتب نبذة عن الخدمة لاظهارها للعملاء...';
// Figma 11104:54723: the page, and the fields' hairline borders
const PAGE_BG = '#F8F8F8';
const FIELD_BORDER = 0.5;

/**
 * An office's «إضافة خدمة» (Figma 10562:81296 empty, 10562:81778 with the
 * type list 9975:142701 open, 10562:81895 with the success sheet
 * 10562:81870 over it; earlier 11104:91584 / 91752 / 54723).
 * «إضافة الخدمة» adds the service straight away (there's no preview step any
 * more) and shows «تمت إضافة الخدمة بنجاح!» (11104:54784).
 */
export default function OfficeAddServiceScreen() {
  const router = useRouter();
  const successRef = useRef<BottomSheetModal>(null);
  const form = useOfficeAddService(() => presentSheet(successRef));
  const enabled = form.canSubmit && !form.saving;
  // The fields under the open type list fade (Figma 10562:81778)
  const dim = form.typeOpen ? 0.6 : 1;

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: PAGE_BG }}
      edges={['top', 'bottom']}
    >
      <View
        className="mb-4 border-b border-[#ECECEC]"
        style={{ borderBottomWidth: FIELD_BORDER, backgroundColor: PAGE_BG }}
      >
        <CompanyFormHeader title="إضافة خدمة" onBack={() => router.back()} />
      </View>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, gap: 20, paddingBottom: 24 }}
        >
          <DropdownField
            testID="office-service-type"
            label="اختر نوع الخدمة"
            placeholder="اختر نوع الخدمة التي تريد اضافتها"
            value={form.type}
            isOpen={form.typeOpen}
            onToggle={form.toggleType}
            borderWidth={FIELD_BORDER}
            // Figma 10562:81778: 12 under the label, the list 2 under the
            // field, flat and evenly padded, its rows 4 apart
            labelGap={12}
            panelGap={2}
            flatPanel
          >
            <View className="gap-1">
              {OFFICE_SERVICE_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  testID={`office-service-type-${type}`}
                  activeOpacity={0.7}
                  onPress={() => form.pickType(type)}
                  className="h-9 justify-center p-2"
                >
                  <Text
                    className={`font-cairo-medium text-[13px] ${
                      form.type === type ? 'text-[#15304D]' : 'text-[#111111]'
                    }`}
                    style={{ lineHeight: 15.6, ...RTL }}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </DropdownField>

          <View className="gap-3">
            <FieldLabel text="عنوان الخدمة" />
            <TextInput
              testID="office-service-title"
              value={form.title}
              onChangeText={form.setTitle}
              placeholder={PLACEHOLDER}
              placeholderTextColor="#979797"
              className="h-[46px] w-full rounded-[8px] border-[#ECECEC] bg-white px-3 text-right font-cairo text-[14px] text-[#111111]"
              style={{ borderWidth: FIELD_BORDER, opacity: dim, ...RTL }}
            />
          </View>

          <View className="gap-1">
              <View className="gap-3">
                <FieldLabel text="وصف الخدمة" />
                <TextInput
                  testID="office-service-description"
                  value={form.description}
                  onChangeText={form.setDescription}
                  placeholder={PLACEHOLDER}
                  placeholderTextColor="#979797"
                  multiline
                  maxLength={OFFICE_SERVICE_DESCRIPTION_MAX}
                  textAlignVertical="top"
                  className="h-[95px] w-full rounded-[8px] border-[#ECECEC] bg-white px-3 pb-8 pt-4 text-right font-cairo text-[14px] text-[#111111]"
                  style={{ borderWidth: FIELD_BORDER, opacity: dim, ...RTL }}
                />
              </View>
              <Text
                testID="office-service-description-note"
                className="font-cairo-medium text-[13px] text-[#111111]"
                style={{ lineHeight: 19, ...RTL }}
              >
                يجب أن لا يتخطى الوصف {OFFICE_SERVICE_DESCRIPTION_MAX} حرف.
              </Text>
            </View>
          </ScrollView>

          {!form.added && (
            // The floating bar (Figma 11104:54733): a white pill holding the button
            <View className="items-center px-4 pb-2 pt-3">
              <View
                testID="office-service-actions"
                className="w-full max-w-[343px] rounded-[44px] border-[#ECECEC] bg-white p-3"
                style={{ borderWidth: 1.4 }}
              >
                <TouchableOpacity
                  testID="office-service-submit"
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !enabled, busy: form.saving }}
                  disabled={!enabled}
                  activeOpacity={0.8}
                  onPress={() => void form.submit()}
                  className="h-12 items-center justify-center rounded-[24px] px-2"
                  style={{
                    backgroundColor: form.canSubmit ? '#15304D' : '#9FADBE',
                  }}
                >
                  {form.saving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text
                      className="font-cairo-bold text-[14px] text-white"
                      style={{ lineHeight: 22, letterSpacing: 0.28 }}
                    >
                      إضافة الخدمة
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </KeyboardAvoidingView>

        <CompanySuccessSheet
          ref={successRef}
          detached
          handleColor="#FAF2DB"
          title="تمت إضافة الخدمة بنجاح!"
          description="الخدمة الآن نشطة ومتاحة في ملفك العقاري. يمكن للمستخدمين تصفحها وبدء التواصل معك مباشرة عبر واتساب، الاتصال، أو المحادثات."
          primaryLabel="عرض الخدمة"
          onPrimary={() => {
            successRef.current?.dismiss();
            // The office's profile, as users see it, over where the form
            // was opened (back returns there)
            if (form.officeId) showOfficeProfileAfterService(form.officeId);
          }}
          secondaryLabel="العودة للرئيسية"
          onSecondary={() => {
            successRef.current?.dismiss();
            resetToIdentityHome('OFFICE');
          }}
        />
      </SafeAreaView>
    );
  }
