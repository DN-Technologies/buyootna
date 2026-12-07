import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import CompanyFormHeader from '@/features/company/components/CompanyFormHeader';

import { FormBar, PAGE_BG, PageIntro } from './form';
import { VerifyBadgeIcon } from './icons';
import {
  ExpiryInput,
  LicenseImageField,
  NewRequestFields,
  RenewalLockedFields,
} from './submit/SubmitFields';
import { useSubmitVerification } from './submit/useSubmitVerification';

/**
 * «تقديم طلب توثيق» as a page (Figma 10541:181051). With `?mode=renew`,
 * «تحديث البيانات» of a verified account whose licence expires within 30
 * days (10541:181415). The form is submit/useSubmitVerification, its fields
 * submit/SubmitFields.
 */
export default function SubmitVerificationScreen() {
  const router = useRouter();
  const form = useSubmitVerification();
  const own = form.isOffice ? 'مكتبك' : 'شركتك';

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: PAGE_BG }}
      edges={['top', 'bottom']}
    >
      <View
        className="border-b border-[#ECECEC] pb-2"
        style={{ borderBottomWidth: 0.5, backgroundColor: PAGE_BG }}
      >
        <CompanyFormHeader title="تقديم طلب توثيق" onBack={() => router.back()} />
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {form.loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#15304D" />
          </View>
        ) : (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, gap: 24 }}
          >
            <PageIntro
              icon={<VerifyBadgeIcon />}
              text={
                form.renew
                  ? `اقترب موعد انتهاء رخصة ${own} المسجلة على بيوتنا. يرجى تجديد الرخصة وإرسال النسخة الجديدة قبل تاريخ الانتهاء للحفاظ على شارة التوثيق في ملف ${own}.`
                  : `أكمل بيانات ${own} وارفع المستندات المطلوبة ليتمكن فريقنا من مراجعتها واعتماد حسابك لتعزيز ثقة العملاء فيك.`
              }
            />

            <View className="gap-5">
              {form.renew ? (
                <RenewalLockedFields form={form} />
              ) : (
                <NewRequestFields form={form} />
              )}
              <ExpiryInput form={form} />
              <LicenseImageField form={form} />
            </View>
          </ScrollView>
        )}

        <FormBar
          testID="verification-submit"
          label="ارسال الطلب"
          busy={form.sending}
          disabled={form.loading}
          onPress={() => void form.send()}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
