import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import CompanyFormHeader from '@/features/company/components/CompanyFormHeader';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import {
  AcceptedCard,
  ActivityCard,
  ExpiryCard,
  LicenseFileCard,
  LicenseNumberCard,
} from './complete/FieldCards';
import { useCompleteVerification } from './complete/useCompleteVerification';
import { FormBar, PAGE_BG, PageIntro } from './form';
import { WarningBadgeIcon } from './icons';
import VerificationResultSheet from './VerificationResultSheet';

/**
 * «استكمال بيانات طلب التوثيق» (Figma 10541:180969, 10541:181077): the
 * fields the admin sent back, each with its reason, are filled again; the
 * rest were accepted and stay as sent. The form is
 * complete/useCompleteVerification, its cards complete/FieldCards.
 */
export default function CompleteVerificationScreen() {
  const router = useRouter();
  const resultSheetRef = useRef<BottomSheetModal>(null);
  const form = useCompleteVerification(() => resultSheetRef.current?.present());
  const { request, issues } = form;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className="flex-1"
      style={{ backgroundColor: PAGE_BG }}
    >
      <View
        className="border-b border-[#ECECEC] pb-2"
        style={{ borderBottomWidth: 0.5 }}
      >
        <CompanyFormHeader
          title={t('companyApp.verify.completeTitle')}
          onBack={() => router.back()}
        />
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {!request ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#15304D" />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={{ padding: 16, gap: 24 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <PageIntro
              icon={<WarningBadgeIcon />}
              color="#B97500"
              semibold
              text={`${t('companyApp.verify.updateNeeded')}${form.note ? `\n${form.note}` : ''}`}
            />

            <View className="w-full gap-4">
              <View className="w-full gap-3">
                <Text
                  className="font-cairo-bold text-[15px] text-[#111111]"
                  style={{ lineHeight: 20, ...TEXT_DIR }}
                >
                  {t('companyApp.verify.fieldsToFix')}
                </Text>
                {issues.licenseFile ? (
                  <LicenseFileCard
                    form={form}
                    request={request}
                    reason={issues.licenseFile}
                  />
                ) : null}
                {issues.licenseNumber ? (
                  <LicenseNumberCard
                    form={form}
                    request={request}
                    reason={issues.licenseNumber}
                  />
                ) : null}
                {issues.licenseActivity ? (
                  <ActivityCard
                    form={form}
                    request={request}
                    reason={issues.licenseActivity}
                  />
                ) : null}
                {issues.licenseExpiry ? (
                  <ExpiryCard
                    form={form}
                    request={request}
                    reason={issues.licenseExpiry}
                  />
                ) : null}
              </View>

              {form.accepted.length ? (
                <AcceptedCard fields={form.accepted} />
              ) : null}
            </View>
          </ScrollView>
        )}

        <FormBar
          testID="verification-resubmit"
          label={t('companyApp.verify.resend')}
          busy={form.sending}
          disabled={!request}
          onPress={() => void form.resend()}
        />
      </KeyboardAvoidingView>

      <VerificationResultSheet
        ref={resultSheetRef}
        variant="sent"
        onDone={() => router.back()}
      />
    </SafeAreaView>
  );
}
