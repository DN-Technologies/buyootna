import { useRouter } from 'expo-router';
import {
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
import FieldLabel from '@/features/company/components/invoice/FieldLabel';
import { OFFICE_SERVICE_TYPES } from '@/shared/api/office.service';

import {
  OFFICE_SERVICE_DESCRIPTION_MAX,
  useOfficeAddService,
} from './useOfficeAddService';

const RTL = { writingDirection: 'rtl' as const };
const PLACEHOLDER = 'اكتب نبذة عن الخدمة لاظهارها للعملاء...';

/**
 * An office's «إضافة خدمة» (Figma 4494:142055, filled 4494:142068, the type
 * list 4494:142347). «اضافة الخدمة» opens its preview, where it's added.
 */
export default function OfficeAddServiceScreen() {
  const router = useRouter();
  const form = useOfficeAddService();

  const openPreview = () => {
    if (!form.canSubmit) return;
    router.push({
      pathname: '/(office)/(listing)/office-service-preview',
      params: form.draft,
    } as never);
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <CompanyFormHeader title="إضافة خدمة" onBack={() => router.back()} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, gap: 20 }}
        >
          <DropdownField
            testID="office-service-type"
            label="اختر نوع الخدمة"
            placeholder="اختر نوع الخدمة التي تريد اضافتها"
            value={form.type}
            isOpen={form.typeOpen}
            onToggle={form.toggleType}
          >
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
                  style={{ lineHeight: 20, ...RTL }}
                >
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </DropdownField>

          <View className="gap-3">
            <FieldLabel text="عنوان الخدمة" />
            <TextInput
              testID="office-service-title"
              value={form.title}
              onChangeText={form.setTitle}
              placeholder={PLACEHOLDER}
              placeholderTextColor="#979797"
              className="h-[46px] w-full rounded-[8px] border border-[#ECECEC] bg-white px-3 text-right font-cairo text-[14px] text-[#111111]"
              style={RTL}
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
                className="h-[95px] w-full rounded-[8px] border border-[#ECECEC] bg-white px-3 pb-8 pt-4 text-right font-cairo text-[14px] text-[#111111]"
                style={RTL}
              />
            </View>
            <Text
              className="font-cairo-medium text-[10px] text-[#111111]"
              style={{ lineHeight: 16, ...RTL }}
            >
              يجب أن لا يتخطى الوصف {OFFICE_SERVICE_DESCRIPTION_MAX} حرف.
            </Text>
          </View>
        </ScrollView>

        <View className="bg-white px-4 py-3">
          <TouchableOpacity
            testID="office-service-submit"
            accessibilityRole="button"
            accessibilityState={{ disabled: !form.canSubmit }}
            disabled={!form.canSubmit}
            activeOpacity={0.8}
            onPress={openPreview}
            className={`h-12 items-center justify-center rounded-[24px] px-5 ${
              form.canSubmit ? 'bg-[#15304D]' : 'bg-[#A6A6A6]'
            }`}
          >
            <Text
              className="font-cairo-semibold text-[14px] text-white"
              style={{ lineHeight: 22 }}
            >
              اضافة الخدمة
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
