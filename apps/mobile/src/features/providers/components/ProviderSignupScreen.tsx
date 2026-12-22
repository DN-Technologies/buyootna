import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ArrowBackIcon } from '@/assets/icons/home/property';
import { useTermsAgreement } from '@/features/auth/terms';
import { t } from '@/shared/i18n';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { PROVIDER_STEPS, STEP_TITLES } from '../steps';
import { useProviderSignup } from '../useProviderSignup';
import { NAVY, ProviderProgress } from './parts';
import {
  IdentityStep,
  PersonalStep,
  PortfolioStep,
  ReviewStep,
  ServicesStep,
  TradesStep,
  WorkStep,
} from './ProviderSignupSteps';

const RTL = TEXT_DIR;

/** Leaves the sign-up for the active persona's home (nothing to go back to). */
function leave() {
  if (router.canGoBack()) router.back();
  else resetToIdentityHome(useAuthStore.getState().activeIdentity?.type);
}

function Message({
  icon,
  title,
  text,
  button,
  onPress,
  testID,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  title: string;
  text: string;
  button: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <View testID={testID} className="flex-1 items-center justify-center px-8">
      <View className="mb-5 h-20 w-20 items-center justify-center rounded-full bg-[#FAF2DB]">
        <Feather name={icon} size={34} color={NAVY} />
      </View>
      <Text className="mb-2 text-center font-cairo-bold text-[20px] text-[#111111]">
        {title}
      </Text>
      <Text
        className="mb-8 text-center font-cairo-medium text-[14px] leading-[22px] text-[#6B6A6A]"
        style={RTL}
      >
        {text}
      </Text>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        className="h-[48px] w-full items-center justify-center rounded-3xl bg-primary"
      >
        <Text className="font-cairo-semibold text-[14px] text-white">{button}</Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * «مقدم خدمة فردي»: the sign-up after the phone and its code, or from an
 * existing account (إضافة حساب). Seven steps with a progress bar, then
 * «تم إرسال طلبك للمراجعة».
 */
export default function ProviderSignupScreen() {
  const s = useProviderSignup();

  // Agreed to here, on its own, as a company (the box starts unticked)
  useEffect(() => {
    useTermsAgreement.getState().setAccepted(false);
  }, []);

  // Already sent or decided: its home shows where it stands
  const status = s.profile?.status;
  const locked = status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED';
  useEffect(() => {
    if (locked && !s.sent) resetToIdentityHome('PROVIDER');
  }, [locked, s.sent]);

  if (s.loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator testID="provider-signup-loading" color={NAVY} />
      </SafeAreaView>
    );
  }

  if (s.unavailable) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <Message
          testID="provider-signup-unavailable"
          icon="clock"
          title={t('more.loginMethod.unavailable')}
          text={t('providers.signupUnavailable')}
          button={t('sharedUi.back')}
          onPress={leave}
        />
      </SafeAreaView>
    );
  }

  if (s.sent) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <Message
          testID="provider-signup-sent"
          icon="check-circle"
          title={t('providers.sentTitle')}
          text={t('providers.sentBody')}
          button={t('auth.signup.backHome')}
          onPress={() => resetToIdentityHome('PROVIDER')}
        />
      </SafeAreaView>
    );
  }

  const number = s.stepIndex + 1;
  const total = PROVIDER_STEPS.length;
  const last = s.step === 'review';

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <View className="flex-row items-center justify-between px-6 pb-2 pt-2">
          <TouchableOpacity
            testID="provider-signup-close"
            accessibilityLabel={t('common.back')}
            onPress={() => (s.stepIndex > 0 ? s.goBack() : leave())}
            className="h-10 w-10 items-center justify-center rounded-full"
          >
            <ArrowBackIcon size={16} color="#111111" />
          </TouchableOpacity>
          <Text className="font-cairo-semibold text-lg text-charcoal">
            {t('providers.signupTitle')}
          </Text>
          <View className="w-10" />
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingVertical: 12 }}
          showsVerticalScrollIndicator={false}
        >
          <Text
            testID="provider-step-title"
            className="mb-5 font-cairo-bold text-[20px] text-[#111111]"
            style={RTL}
          >
            {STEP_TITLES[s.step]}
          </Text>

          {s.step === 'personal' && <PersonalStep s={s} />}
          {s.step === 'trades' && <TradesStep s={s} />}
          {s.step === 'services' && <ServicesStep s={s} />}
          {s.step === 'work' && <WorkStep s={s} />}
          {s.step === 'portfolio' && <PortfolioStep s={s} />}
          {s.step === 'identity' && <IdentityStep s={s} />}
          {s.step === 'review' && <ReviewStep s={s} />}

          <View className="mt-auto pt-6">
            <ProviderProgress step={number} total={total} />
            <View className="w-full flex-row items-center" style={{ gap: 8 }}>
              <TouchableOpacity
                testID="provider-signup-next"
                activeOpacity={0.8}
                disabled={s.saving}
                onPress={() => void s.next()}
                className={`h-[48px] flex-1 items-center justify-center rounded-3xl border border-[#15304D] ${s.saving ? 'bg-primary/70' : 'bg-primary'}`}
              >
                {s.saving ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text className="font-cairo-semibold text-[14px] leading-[21px] text-white">
                    {last
                      ? t('bstories.details.send')
                      : s.step === 'portfolio' && !(s.profile?.portfolio.length)
                        ? t('providers.skip')
                        : t('auth.signup.next')}
                  </Text>
                )}
              </TouchableOpacity>
              {s.stepIndex > 0 && (
                <TouchableOpacity
                  testID="provider-signup-back"
                  activeOpacity={0.8}
                  onPress={s.goBack}
                  className="h-[46px] w-[91px] items-center justify-center rounded-3xl"
                >
                  <Text className="font-cairo-semibold text-[14px] leading-[21px] text-[#111111]">
                    {t('auth.signup.previous')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
