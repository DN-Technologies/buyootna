import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { serviceAreaName } from '@/features/auth/utils/signupOptions';
import EditProfileHero from '@/features/business-edit-profile/EditProfileHero';
import EditProfileSaveBar from '@/features/business-edit-profile/EditProfileSaveBar';
import EditProfileToast from '@/features/business-edit-profile/EditProfileToast';
import LicenseReadOnlySection from '@/features/business-edit-profile/LicenseReadOnlySection';
import PhoneCodeSheet from '@/features/business-edit-profile/PhoneCodeSheet';
import { verificationRoutes } from '@/features/company/verification/verificationRoutes';
import { ChangePasswordOtpSheet } from '@/shared/components/auth/ChangePasswordOtpSheet';
import { serviceName,SPECIALTIES } from '@/shared/data/serviceCatalog';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { t } from '@/shared/i18n';
import { pickSquareImage } from '@/shared/utils/pickImage';

import CompanyFormHeader from './CompanyFormHeader';
import {
  CompanyGeneralInfoSection,
  CompanyLicenseSection,
  KUWAIT_AREAS,
  SelectionModal,
} from './edit-profile';
import { useCompanyEditProfile } from './edit-profile/useCompanyEditProfile';

export default function CompanyEditProfile() {
  const router = useRouter();
  // A verified company keeps its name and «التخصص» (owner)
  const { avatarUrl, activeIdentity, isVerified } = useIdentity();
  const profile = useCompanyEditProfile();
  const {
    control,
    formState: { errors },
  } = profile.form;
  const { identity, setIdentityField } = profile;

  // Logo: a square-cropped gallery image (same permission pattern as the
  // individual AvatarPicker), held until save rides the multipart PATCH
  const pickLogo = async () => {
    // The shared square picker: opens at once on iPhone (owner)
    const picked = await pickSquareImage();
    if (picked) profile.setLogoFile(picked);
  };

  const company = activeIdentity?.companyData;
  // A licence change goes through «طلب التوثيق» (owner): its renewal once
  // verified
  const routes = verificationRoutes(false);
  const openLicence = () =>
    router.push((isVerified ? routes.renew : routes.submit) as never);

  // Figma 11312:199251 (with a company's fields)
  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <CompanyFormHeader
          title={t('officeApp.profile.edit')}
          onBack={() => router.back()}
        />

        <View className="flex-1">
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
          >
            <EditProfileHero
              type="COMPANY"
              coverUri={profile.cover.shownUri}
              logoUri={profile.logoFile?.uri || avatarUrl}
              name={company?.name}
              onPickCover={profile.cover.open}
              onPickLogo={pickLogo}
            />

            <View className="mt-2 gap-6 px-4">
              <View>
                <CompanyGeneralInfoSection
                  control={control}
                  errors={errors}
                  identity={identity}
                  setIdentityField={setIdentityField}
                  onOpenServiceAreas={() =>
                    profile.setServiceAreasModalVisible(true)
                  }
                  emailNeedsCode={profile.emailNeedsCode}
                  sendEmailCode={profile.sendEmailCode}
                  phoneRequired={profile.phoneRequired}
                  phoneCodeState={profile.phone.state}
                  onSendPhoneCode={profile.phone.send}
                  nameLocked={isVerified}
                />
                {/* «التخصص» (a verified company keeps it) */}
                <CompanyLicenseSection
                  specialty={identity.specialty}
                  locked={isVerified}
                  onOpenActivityModal={() =>
                    profile.setActivityModalVisible(true)
                  }
                />
              </View>

              <View className="h-px w-full bg-[#ECECEC]" />

              <LicenseReadOnlySection
                license={{
                  activity: company?.licenseActivity,
                  number: company?.licenseNumber,
                  expiry: company?.licenseExpiry,
                  fileUrl: company?.licenseFileUrl,
                }}
                onUpdateLicense={openLicence}
              />
            </View>
          </ScrollView>

          <EditProfileToast toast={profile.toast} />
        </View>

        <EditProfileSaveBar
          enabled={profile.canSubmit}
          isSubmitting={profile.isSubmitting}
          onPress={profile.submit}
        />

        {/* Modals */}
        <SelectionModal
          visible={profile.activityModalVisible}
          title={t('companyApp.filter.chooseSpecialty')}
          // The services catalogue's specialties, as إضافة خدمة and طلب
          // عرض سعر
          options={SPECIALTIES}
          optionLabel={serviceName}
          selectedValue={identity.specialty}
          onSelect={(val) => setIdentityField('specialty', val)}
          onClose={() => profile.setActivityModalVisible(false)}
        />

        <SelectionModal
          visible={profile.serviceAreasModalVisible}
          title={t('companyApp.profile.pickAreas')}
          options={KUWAIT_AREAS}
          optionLabel={serviceAreaName}
          selectedValue={identity.serviceAreas}
          onSelect={(val) => setIdentityField('serviceAreas', val)}
          onClose={() => profile.setServiceAreasModalVisible(false)}
        />
      </KeyboardAvoidingView>

      {/* «تحقق من الرقم»: the SMS code for a new (or unproven) phone */}
      <PhoneCodeSheet
        ref={profile.phone.check.sheetRef}
        otpInputRef={profile.phone.check.otpInputRef}
        otp={profile.phone.check.otp}
        onOtpChange={profile.phone.check.setOtp}
        otpError={profile.phone.check.otpError}
        destination={profile.phone.check.destination}
        secondsLeft={profile.phone.check.secondsLeft}
        isReady={profile.phone.check.isReady}
        limitReachedMessage={profile.phone.check.limitReachedMessage}
        onResend={profile.phone.check.resend}
        onVerify={profile.phone.check.verify}
        isSubmitting={profile.phone.check.isSubmitting}
      />

      {/* Emailed code for a new email address */}
      <ChangePasswordOtpSheet
        ref={profile.emailCheck.sheetRef}
        testID="email-otp-sheet"
        title={t('companyApp.profile.verifyEmail')}
        otpInputRef={profile.emailCheck.otpInputRef}
        otp={profile.emailCheck.otp}
        onOtpChange={profile.emailCheck.setOtp}
        otpError={profile.emailCheck.otpError}
        maskedPhone={profile.emailCheck.destination}
        secondsLeft={profile.emailCheck.secondsLeft}
        isReady={profile.emailCheck.isReady}
        limitReachedMessage={profile.emailCheck.limitReachedMessage}
        onResendOtp={profile.emailCheck.resend}
        onVerifyOtp={profile.emailCheck.verify}
        isSubmitting={profile.emailCheck.isSubmitting}
      />
    </SafeAreaView>
  );
}
