import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ShowIcon } from '@/assets/icons/settings';
import { PREFS_TEXT } from '@/features/business-stories/preferences/strings';
import { DeactivateAccountSheet } from '@/features/individual/components/settings';
import AccountActions from '@/features/individual/components/settings/AccountActions';
import AccountSecuritySection from '@/features/individual/components/settings/AccountSecuritySection';
import {
  LoginMethodSheet,
  LoginMethodToast,
} from '@/features/individual/components/settings/login-method';
import NotificationsSection from '@/features/individual/components/settings/NotificationsSection';
import PoliciesSection from '@/features/individual/components/settings/PoliciesSection';
import PrivacySettingsSection from '@/features/individual/components/settings/PrivacySettingsSection';
import SettingsHeader from '@/features/individual/components/settings/SettingsHeader';
import SettingsSection from '@/features/individual/components/settings/SettingsSection';
import SettingsSkeleton from '@/features/individual/components/settings/SettingsSkeleton';
import SupportSection from '@/features/individual/components/settings/SupportSection';
import { useDeleteAccount } from '@/features/individual/hooks/useDeleteAccount';
import { useUserSettings } from '@/features/individual/hooks/useUserSettings';
import LanguageMenuItem from '@/shared/components/ui/LanguageMenuItem';
import MenuItem from '@/shared/components/ui/MenuItem';
import PdfLanguageMenuItem from '@/shared/components/ui/PdfLanguageMenuItem';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { useLanguageChoice } from '@/shared/hooks/config/useLanguageChoice';
import { usePdfLanguageChoice } from '@/shared/hooks/config/usePdfLanguageChoice';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';

export default function SettingsScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const deactivateSheetRef = useRef<BottomSheetModal>(null);
  const loginMethodSheetRef = useRef<BottomSheetModal>(null);
  // "تم تحديث طريقة تسجيل الدخول بنجاح." for a few seconds after saving
  const [savedToast, setSavedToast] = useState<string | null>(null);
  useEffect(() => {
    if (!savedToast) return;
    const timer = setTimeout(() => setSavedToast(null), 3000);
    return () => clearTimeout(timer);
  }, [savedToast]);

  const settings = useUserSettings();
  // Business Stories D1: a customer's shares of their saved searches
  const storiesOn = useFeatureFlag('business-stories');
  // Business Stories F1: the teams this account is in (invites too)
  const teamOn = useFeatureFlag('bstories-team');
  const isCustomer = useAuthStore((state) => state.activeIdentity?.type === 'INDIVIDUAL');
  const handleDeleteAccount = useDeleteAccount();
  const languageChoice = useLanguageChoice();
  const pdfLanguageChoice = usePdfLanguageChoice();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <SettingsHeader onBack={() => router.back()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60, paddingTop: 16 }}
      >
        {settings.isLoading ? (
          <SettingsSkeleton />
        ) : (
          <View className="gap-6 px-5">
            <NotificationsSection
              onNotifications={() => router.push('/notifications')}
            />
            {/* «لغة الفواتير» is for everyone (owner, 2026-12-21): a PDF
                needs no English layout; the app's own language waits for
                its flag */}
            <SettingsSection title={t('settings.language.title')}>
              {languageChoice.visible && (
                <LanguageMenuItem
                  label={languageChoice.label}
                  onPress={languageChoice.choose}
                />
              )}
              <PdfLanguageMenuItem
                label={pdfLanguageChoice.label}
                onPress={pdfLanguageChoice.choose}
              />
            </SettingsSection>
            <AccountSecuritySection
              onChangePassword={() => router.push('/change-password')}
              onDevices={() => router.push('/devices')}
              onLoginMethod={() => loginMethodSheetRef.current?.present()}
              onBlocked={() => router.push('/blocked')}
            />
            <PrivacySettingsSection
              showPhone={settings.showPhone}
              showWhatsapp={settings.showWhatsapp}
              hideActivity={settings.hideActivity}
              hideOfficeAds={settings.hideOfficeAds}
              onChange={settings.updateSettings}
            />
            {storiesOn && isCustomer && (
              <SettingsSection title={PREFS_TEXT.section}>
                <MenuItem
                  icon={ShowIcon}
                  title={PREFS_TEXT.settingsRow}
                  onPress={() => router.push('/preference-shares' as never)}
                />
                {teamOn && (
                  <MenuItem
                    icon={ShowIcon}
                    title={t('storyTeam.settingsRow')}
                    onPress={() => router.push('/stories/memberships' as never)}
                  />
                )}
              </SettingsSection>
            )}
            <SupportSection
              onAbout={() => router.push('/about')}
              onFaq={() => router.push('/faq')}
              onContact={() => router.push('/contact')}
            />
            <PoliciesSection
              onPrivacy={() => router.push('/privacy')}
              onTerms={() => router.push('/terms')}
            />
            <AccountActions
              onDelete={handleDeleteAccount}
              onDeactivate={() => deactivateSheetRef.current?.present()}
            />
          </View>
        )}
      </ScrollView>

      {/* Multi-step deactivation (Figma 1684-60307, 60321, 60354, 60387, 60280) */}
      <DeactivateAccountSheet ref={deactivateSheetRef} userPhone={user?.phone} />

      <LoginMethodSheet ref={loginMethodSheetRef} onSaved={setSavedToast} />
      {savedToast && <LoginMethodToast kind="success" message={savedToast} />}
    </SafeAreaView>
  );
}
