import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import DropdownField from '@/features/company/components/add-service/DropdownField';
import CompanyFormHeader from '@/features/company/components/CompanyFormHeader';
import CompanySubmitButton from '@/features/company/components/CompanySubmitButton';
import CompanySuccessSheet from '@/features/company/components/CompanySuccessSheet';
import { OFFICE_SERVICE_TYPES } from '@/shared/api/office.service';
import { t } from '@/shared/i18n';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { presentSheet } from '@/shared/utils/presentSheet';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { serviceTypeName } from './officeServices.utils';
import { ServiceTextFields } from './ServiceFields';
import { useOfficeAddService } from './useOfficeAddService';

/**
 * An office's «اضافة خدمة» (Figma 11120:180106, the types open 11120:180289,
 * the success sheet 11120:180387): from «ادارة الخدمات» and the «+» sheet.
 */
export default function OfficeAddServiceScreen() {
  const router = useRouter();
  const successRef = useRef<BottomSheetModal>(null);
  const form = useOfficeAddService(() => presentSheet(successRef));

  return (
    <SafeAreaView className="flex-1 bg-white">
      <CompanyFormHeader title={t('officeApp.addService')} onBack={() => router.back()} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 20 }}
        >
          <DropdownField
            testID="office-service-type"
            label={t('officeApp.services.type')}
            placeholder={t('officeApp.services.typePlaceholder')}
            value={form.type ? serviceTypeName(form.type) : form.type}
            isOpen={form.typeOpen}
            onToggle={form.toggleType}
            radius={8}
            labelGap={12}
            panelGap={2}
          >
            <View className="gap-0.5">
              {OFFICE_SERVICE_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  testID={`office-service-type-${type}`}
                  activeOpacity={0.7}
                  onPress={() => form.pickType(type)}
                  className="h-8 justify-center"
                >
                  <Text
                    className="font-cairo text-[14px] leading-[21px] text-[#111111]"
                    style={TEXT_DIR}
                  >
                    {serviceTypeName(type)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </DropdownField>
          <ServiceTextFields
            title={form.title}
            description={form.description}
            onTitle={form.setTitle}
            onDescription={form.setDescription}
            descriptionRequired
          />
        </ScrollView>
        <View className="bg-white px-4 py-3">
          <CompanySubmitButton
            label={t('officeApp.services.publish')}
            disabled={!form.canSubmit || form.saving}
            onPress={() => void form.submit()}
          />
        </View>
      </KeyboardAvoidingView>

      <CompanySuccessSheet
        ref={successRef}
        title={t('officeApp.services.publishedTitle')}
        description={t('officeApp.services.publishedBody')}
        primaryLabel={t('officeApp.services.addAnother')}
        onPrimary={() => successRef.current?.dismiss()}
        secondaryLabel={t('discover.backHome')}
        onSecondary={() => {
          successRef.current?.dismiss();
          resetToIdentityHome('OFFICE');
        }}
      />
    </SafeAreaView>
  );
}
