import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import * as DocumentPicker from 'expo-document-picker';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import {
  CompanySignupFormValues,
  createCompanySignupSchema,
  getStep1Fields,
  STEP_2_FIELDS,
} from '@/features/auth/companyAuthSchemas';
import { TermsAgreement } from '@/features/auth/components/TermsAgreement';
import { useSignupServices } from '@/features/auth/hooks/useSignupServices';
import { requireTermsAccepted, useTermsAgreement } from '@/features/auth/terms';
import SubServicePickerSheet from '@/features/company/components/services/SubServicePickerSheet';
import SelectionBottomSheet from '@/shared/components/feedback/SelectionBottomSheet';
import SuccessBottomSheet from '@/shared/components/feedback/SuccessBottomSheet';
import MapPickerModal from '@/shared/components/map/MapPickerModal';
import { serviceName,SPECIALTIES } from '@/shared/data/serviceCatalog';
import type { ResendOtpResult } from '@/shared/hooks/verification/useOtpResendTimer';
import { t } from '@/shared/i18n';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { isCoordinates } from '@/shared/utils/location';
import type { PickedImage } from '@/shared/utils/pickImage';

import {
  LICENSE_ACTIVITIES,
  licenseActivityName,
  SERVICE_AREAS,
  serviceAreaName,
} from '../../utils/signupOptions';
import { IndividualSignupOtpStep } from '../individual/IndividualSignupOtpStep';
import { CompanySignupProgress } from './CompanySignupProgress';
import { SignupStep1, SignupStep2 } from './CompanySignupSteps';

// «تحقق من الرمز» after the form's steps (a new sign-up only)
const OTP_STEP = 4;

interface CompanySignupFormProps {
  type: 'company' | 'office';
  // 'otp': the account waits for the emailed code (sign-up's last step)
  onSubmit: (data: CompanySignupFormValues) => Promise<boolean | 'otp'>;
  // «تحقق من الرمز» (a new sign-up): where the code went, and checking it
  otpEmail?: string;
  onVerifyOtp?: (otp: string) => Promise<boolean>;
  onResendOtp?: () => Promise<ResendOtpResult>;
  logoFile: PickedImage | null;
  pickLogo: () => void;
  // An office's licence image; a company sends its licence later
  licenseFile?: DocumentPicker.DocumentPickerAsset | null;
  pickLicense?: () => void;
  isLoading?: boolean;
  // False when adding an identity to an already logged-in account — that
  // account already has an email/phone/password, so skip collecting them.
  includeAccountFields?: boolean;
  // «العودة الى الرئيسية» on the success sheet; defaults to the guest /
  // individual home (a new sign-up)
  onSuccessDone?: () => void;
}

export const CompanySignupForm: React.FC<CompanySignupFormProps> = ({
  type,
  onSubmit,
  logoFile,
  pickLogo,
  licenseFile,
  pickLicense,
  isLoading = false,
  includeAccountFields = true,
  onSuccessDone,
  otpEmail,
  onVerifyOtp,
  onResendOtp,
}) => {
  const [step, setStep] = useState(1);
  // Figma: a new sign-up is the name and the account (1/2), then the
  // company's details with «التخصص» first (2/2). Adding a company to a
  // logged-in account is one page (Figma 8782:32221). An office keeps its
  // two steps; its licence comes with «طلب التوثيق» from المزيد
  const singlePage = !includeAccountFields && type === 'company';
  const lastStep = singlePage ? 1 : 2;
  const [hqAddressLabel, setHqAddressLabel] = useState<string>('');
  const [showMapPicker, setShowMapPicker] = useState(false);

  const activitySheetRef = useRef<BottomSheetModal>(null);
  const specialtySheetRef = useRef<BottomSheetModal>(null);
  const serviceAreasSheetRef = useRef<BottomSheetModal>(null);
  const successSheetRef = useRef<BottomSheetModal>(null);

  const { control, handleSubmit, trigger, setValue, watch } =
    useForm<CompanySignupFormValues>({
      resolver: zodResolver(createCompanySignupSchema(includeAccountFields)),
      defaultValues: {
        type: type,
      },
      mode: 'onTouched',
    });

  const selectedActivity = watch('licenseActivity');
  const selectedSpecialty = watch('specialty');
  const selectedServiceAreas = watch('serviceAreas');
  const services = useSignupServices(selectedSpecialty, (value) =>
    setValue('services', value, { shouldValidate: true }),
  );

  useEffect(() => {
    setValue('type', type);
  }, [type, setValue]);

  const handleNextStep = async () => {
    let isStepValid = false;
    if (step === 1) {
      isStepValid = await trigger(getStep1Fields(includeAccountFields));
    } else if (step === 2) {
      isStepValid = await trigger(STEP_2_FIELDS);
    }

    if (isStepValid) {
      setStep((prev) => prev + 1);
    }
  };

  const handlePrevStep = () => {
    setStep((prev) => prev - 1);
  };

  // A company or office is agreed to here, on its own: the box starts
  // unticked, whatever was ticked earlier in the session
  useEffect(() => {
    useTermsAgreement.getState().setAccepted(false);
  }, []);

  const handleFinalSubmit = async (data: CompanySignupFormValues) => {
    // Every flow using this form, not only sign-up: «إضافة حساب» › شركة /
    // مكتب showed the box but created the profile unticked (QA)
    if (!requireTermsAccepted()) return;
    const result = await onSubmit(data);
    // The code comes last: the account is made only once it's right (QA)
    if (result === 'otp') setStep(OTP_STEP);
    else if (result) successSheetRef.current?.present();
  };

  // Leaves the finished sign-up once, however the sheet was closed: it was
  // dismissible by a tap outside, which skipped this and left the user on a
  // screen with no way forward (QA)
  const leftRef = useRef(false);
  const leaveSignup = () => {
    if (leftRef.current) return;
    leftRef.current = true;
    if (onSuccessDone) onSuccessDone();
    else resetToIdentityHome(null);
  };
  const closeSuccessModal = () => {
    successSheetRef.current?.dismiss();
    leaveSignup();
  };

  // A company or an office is live at once; «موثق» comes with «طلب التوثيق»
  const successMessage =
    type === 'office'
      ? t('auth.signup.officeActivated')
      : t('auth.signup.companyActivated');

  return (
    <View className="flex-1">
      {step === 1 && (
        <SignupStep1
          control={control}
          type={type}
          includeAccountFields={includeAccountFields}
        />
      )}
      {(step === 2 || (singlePage && step === 1)) && (
        <SignupStep2
          control={control}
          type={type}
          logoFile={logoFile}
          pickLogo={pickLogo}
          addingIdentity={!includeAccountFields}
          onOpenSpecialtySheet={() => specialtySheetRef.current?.present()}
          // The services belong to a specialty: that first
          onOpenServicesSheet={() =>
            selectedSpecialty
              ? services.open()
              : specialtySheetRef.current?.present()
          }
          onOpenServiceAreasSheet={() =>
            serviceAreasSheetRef.current?.present()
          }
          onOpenLocationSheet={() => setShowMapPicker(true)}
          hqAddressLabel={hqAddressLabel}
        />
      )}

      {step === OTP_STEP && onVerifyOtp && onResendOtp ? (
        <IndividualSignupOtpStep
          identifier={otpEmail ?? ''}
          isLoading={isLoading}
          onResendOtp={onResendOtp}
          onSubmit={async (otp) => {
            const verified = await onVerifyOtp(otp);
            if (verified) successSheetRef.current?.present();
            return verified;
          }}
        />
      ) : (
      /* Footer (Figma): the progress, then the main button with «السابق»
         at its left */
      <View className="mt-auto pt-6">
        {step === lastStep && <TermsAgreement />}
        {!singlePage && <CompanySignupProgress step={step} totalSteps={lastStep} />}

        <View className="w-full flex-row items-center" style={{ gap: 8 }}>
          <TouchableOpacity
            testID="company-signup-submit"
            activeOpacity={0.8}
            onPress={
              step < lastStep ? handleNextStep : handleSubmit(handleFinalSubmit)
            }
            disabled={step === lastStep && isLoading}
            className={`h-[48px] flex-1 items-center justify-center rounded-3xl border border-[#15304D] ${step === lastStep && isLoading ? 'bg-primary/70' : 'bg-primary'}`}
          >
            {step === lastStep && isLoading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text className="font-cairo-semibold text-[14px] leading-[21px] text-white">
                {step < lastStep
                  ? t('auth.signup.next')
                  : includeAccountFields || type === 'company'
                    ? t('auth.createAccount')
                    : t('auth.signup.addIdentity')}
              </Text>
            )}
          </TouchableOpacity>

          {step > 1 && (
            <TouchableOpacity
              testID="company-signup-back"
              activeOpacity={0.8}
              onPress={handlePrevStep}
              className="h-[46px] w-[91px] items-center justify-center rounded-3xl"
            >
              <Text className="font-cairo-semibold text-[14px] leading-[21px] text-[#111111]">
                {t('auth.signup.previous')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      )}

      {/* «التخصص»: the services catalogue's مجال التخصص */}
      <SelectionBottomSheet
        ref={specialtySheetRef}
        title={t('auth.business.chooseSpecialty')}
        options={SPECIALTIES}
        optionLabel={serviceName}
        selectedValue={selectedSpecialty}
        onSelect={(val) => {
          if (val !== selectedSpecialty) services.reset();
          setValue('specialty', val, { shouldValidate: true });
        }}
      />

      {/* «الخدمات»: the chosen specialty's services */}
      <SubServicePickerSheet
        ref={services.sheetRef}
        options={services.options}
        selected={services.selected}
        disabled={[]}
        onToggle={services.toggle}
        canAdd={services.canAdd}
        needsTitle={services.needsTitle}
        title={services.title}
        onTitleChange={services.setTitle}
        isSubmitting={false}
        onAdd={services.add}
      />

      <SelectionBottomSheet
        ref={activitySheetRef}
        title={t('auth.business.chooseActivity')}
        options={LICENSE_ACTIVITIES}
        optionLabel={licenseActivityName}
        selectedValue={selectedActivity}
        onSelect={(val) =>
          setValue('licenseActivity', val, { shouldValidate: true })
        }
      />

      <SelectionBottomSheet
        ref={serviceAreasSheetRef}
        title={t('auth.business.chooseServiceAreas')}
        options={SERVICE_AREAS}
        optionLabel={serviceAreaName}
        selectedValue={selectedServiceAreas}
        onSelect={(val) =>
          setValue('serviceAreas', val, { shouldValidate: true })
        }
      />

      {(() => {
        const hqLocationVal = watch('hqLocation');
        let initialLat: number | undefined;
        let initialLng: number | undefined;
        if (hqLocationVal && isCoordinates(hqLocationVal)) {
          const [latStr, lngStr] = hqLocationVal.split(',');
          initialLat = parseFloat(latStr);
          initialLng = parseFloat(lngStr);
        }
        return (
          <MapPickerModal
            visible={showMapPicker}
            onClose={() => setShowMapPicker(false)}
            onConfirm={(addressName, lat, lng) => {
              // The address name, not the pin: it is what the profile shows
              // and what location search matches
              setValue('hqLocation', addressName || `${lat},${lng}`, {
                shouldValidate: true,
              });
              setHqAddressLabel(addressName);
            }}
            initialLat={initialLat}
            initialLng={initialLng}
          />
        );
      })()}

      <SuccessBottomSheet
        ref={successSheetRef}
        // An office is active at once: registered, not a request under
        // review (QA), so no review time either
        title={type === 'office' ? t('auth.signup.registered') : t('auth.signup.companyCreated')}
        description={successMessage}
        buttonText={t('auth.signup.backHome')}
        onPress={closeSuccessModal}
        // Only «العودة الى الرئيسية» closes it, and any close still leaves
        dismissible={false}
        onDismiss={leaveSignup}
        iconType="check"
      />
    </View>
  );
};
