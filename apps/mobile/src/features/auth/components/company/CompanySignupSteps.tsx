import { Feather } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { Control, Controller } from 'react-hook-form';
import { Platform, Text, TouchableOpacity, View } from 'react-native';

import { CompanySignupFormValues } from '@/features/auth/companyAuthSchemas';
import FormInput from '@/shared/components/ui/FormInput';
import { serviceName } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { keepBusinessNameChars } from '@/shared/utils/businessName';
import { ABOUT_MAX_LENGTH } from '@/shared/utils/location';
import type { PickedImage } from '@/shared/utils/pickImage';
import { TEXT_DIR } from '@/shared/utils/rtlText';
import { uploadFormatsHint } from '@/shared/utils/uploadHint';

import { licenseActivityName, serviceAreaName } from '../../utils/signupOptions';

interface StepProps {
  control: Control<CompanySignupFormValues>;
  type: 'company' | 'office';
}

interface Step1Props extends StepProps {
  // False when adding an identity to an already logged-in account — that
  // account already has an email/phone/password, so hide those fields.
  includeAccountFields?: boolean;
}

// The design's icons (Figma, company sign-up), at the input's end (left)
const ICON = { width: 18, height: 18 };
const ChevronDown = () => (
  <Image source={require('@/assets/icons/company-signup/chevron-down.svg')} style={ICON} />
);
const LocationPin = () => (
  <View style={ICON} className="items-center justify-center">
    <Image
      source={require('@/assets/icons/company-signup/location.svg')}
      style={{ width: 14.25, height: 15.75 }}
    />
  </View>
);

// «التخصص»: the services catalogue's specialty, which matches requests and
// the company's services (its licence comes with «طلب التوثيق»)
const SpecialtyField = ({
  control,
  onPress,
}: {
  control: Control<CompanySignupFormValues>;
  onPress: () => void;
}) => (
  <TouchableOpacity testID="signup-specialty" activeOpacity={1} onPress={onPress}>
    <FormInput
      variant="new"
      control={control}
      name="specialty"
      displayValue={serviceName}
      label={t('auth.business.specialty')}
      placeholder={t('auth.business.specialtyPlaceholder')}
      editable={false}
      pointerEvents="none"
    />
  </TouchableOpacity>
);

/** Figma 8782:31934: the name, then the account (a new sign-up only). */
export const SignupStep1: React.FC<Step1Props> = ({
  control,
  type,
  includeAccountFields = true,
}) => (
  <View className="w-full">
    <FormInput
      variant="new"
      control={control}
      name="name"
      label={type === 'office' ? t('auth.business.officeName') : t('auth.business.companyName')}
      placeholder={type === 'office' ? t('auth.business.officeName') : t('auth.business.companyName')}
      // Letters and spaces only (QA: numbers and symbols got through)
      sanitize={keepBusinessNameChars}
    />
    {includeAccountFields && (
      <>
        {/* One field, as an individual's sign-up (QA: an email and a phone
            field read as both being needed). The code goes by email or SMS */}
        <FormInput
          variant="new"
          control={control}
          name="identifier"
          label={t('auth.field.emailOrPhone')}
          placeholder="alisalem@gmail.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          testID="company-signup-identifier-input"
        />
        <FormInput
          variant="new"
          control={control}
          name="password"
          label={t('auth.field.password')}
          placeholder="**************"
          isPassword={true}
        />
        <FormInput
          variant="new"
          control={control}
          name="confirmPassword"
          label={t('auth.field.confirmPassword')}
          placeholder="**************"
          isPassword={true}
        />
      </>
    )}
  </View>
);

interface Step2Props extends StepProps {
  logoFile: PickedImage | null;
  pickLogo: () => void;
  onOpenSpecialtySheet?: () => void;
  // A company ticks its services from the specialty's list; an office types
  onOpenServicesSheet?: () => void;
  onOpenServiceAreasSheet?: () => void;
  onOpenLocationSheet?: () => void;
  hqAddressLabel?: string;
  // Adding a company to a logged-in account (Figma 8782:32221): «الخدمات»
  // in a secondary tone, «مناطق تقديم الخدمة» optional
  addingIdentity?: boolean;
}

/** Figma 5550:132507 (sign-up, step 2) and 8782:32221 (adding a company). */
export const SignupStep2: React.FC<Step2Props> = ({
  control,
  type,
  logoFile,
  pickLogo,
  onOpenSpecialtySheet,
  onOpenServicesSheet,
  onOpenServiceAreasSheet,
  onOpenLocationSheet,
  hqAddressLabel,
  addingIdentity = false,
}) => {
  const isCompany = type === 'company';
  const aboutLabel = isCompany ? t('auth.business.aboutCompany') : t('auth.business.aboutOffice');
  const servicesProps = {
    variant: 'new' as const,
    control,
    name: 'services' as const,
    label: t('auth.business.services'),
    isRequired: false,
    ...(addingIdentity
      ? {
          labelColor: '#6B6A6A',
          placeholder: t('auth.business.servicesPlaceholder'),
          placeholderColor: '#A0A0A0',
        }
      : { placeholder: t('auth.business.specialtyPlaceholder') }),
  };
  const logoLabel = isCompany ? t('auth.business.companyLogo') : t('auth.business.officeLogo');

  return (
    <View className="w-full">
      {isCompany && onOpenSpecialtySheet && (
        <SpecialtyField control={control} onPress={onOpenSpecialtySheet} />
      )}

      {isCompany && onOpenServicesSheet ? (
        <TouchableOpacity
          testID="signup-services"
          accessibilityRole="button"
          activeOpacity={1}
          onPress={onOpenServicesSheet}
        >
          <FormInput
            {...servicesProps}
            editable={false}
            pointerEvents="none"
            rightIcon={<ChevronDown />}
          />
        </TouchableOpacity>
      ) : (
        <FormInput {...servicesProps} />
      )}

      <Controller
        control={control}
        name="hqLocation"
        render={({ fieldState: { error } }) => (
          <View className="mb-5 w-full">
            <Text
              className="mb-3 font-cairo-medium text-[14px] leading-[21px] text-[#111111]"
              style={TEXT_DIR}
            >
              {t('auth.business.headquarters')}
              {isCompany && <Text style={{ color: '#D12121' }}>*</Text>}
            </Text>
            <TouchableOpacity
              testID="signup-hq-location"
              activeOpacity={0.8}
              onPress={onOpenLocationSheet}
              className="h-[46px] w-full flex-row items-center rounded-lg border bg-white px-3"
              style={{ borderColor: error ? '#EF4444' : '#ECECEC' }}
            >
              <Text
                numberOfLines={1}
                className="flex-1 font-cairo text-[14px]"
                style={{
                  color: hqAddressLabel ? '#111111' : '#979797',
                  textAlign: 'left',
                  ...TEXT_DIR,
                }}
              >
                {hqAddressLabel ||
                  (isCompany ? t('auth.business.whereCompany') : t('auth.business.whereOffice'))}
              </Text>
              <View style={{ marginStart: 8 }}>
                <LocationPin />
              </View>
            </TouchableOpacity>
            {error && (
              <Text
                className="mt-1.5 font-cairo-medium text-xs text-red-500"
                style={{ textAlign: 'left', ...TEXT_DIR }}
              >
                {error.message}
              </Text>
            )}
          </View>
        )}
      />

      {isCompany && onOpenServiceAreasSheet && (
        <TouchableOpacity
          testID="signup-service-areas"
          activeOpacity={1}
          onPress={onOpenServiceAreasSheet}
        >
          <FormInput
            variant="new"
            control={control}
            name="serviceAreas"
            displayValue={serviceAreaName}
            label={t('auth.business.serviceAreas')}
            placeholder={t('auth.business.chooseServiceAreas')}
            editable={false}
            pointerEvents="none"
            isRequired={!addingIdentity}
            rightIcon={<ChevronDown />}
          />
        </TouchableOpacity>
      )}

      <FormInput
        variant="new"
        control={control}
        name="about"
        label={aboutLabel}
        placeholder={isCompany ? t('auth.business.aboutCompanyPlaceholder') : t('auth.business.aboutOfficePlaceholder')}
        multiline={true}
        maxLength={ABOUT_MAX_LENGTH}
        isRequired={false}
      />

      <View className="mb-5 w-full">
        <Text
          className="mb-3 font-cairo-medium text-[14px] leading-[21px] text-[#111111]"
          style={TEXT_DIR}
        >
          {logoLabel}
        </Text>
        <TouchableOpacity
          testID="signup-logo"
          activeOpacity={0.7}
          onPress={pickLogo}
          className="w-full items-center justify-center rounded border border-dashed bg-white px-6 py-4"
          style={{ borderColor: logoFile ? '#22C55E' : '#D7D7D7' }}
        >
          <View className="w-full items-center justify-center gap-2">
            <View className="size-12 items-center justify-center rounded-full bg-[#F5F7F9]">
              {logoFile ? (
                <Feather name="check" size={22} color="#22C55E" />
              ) : (
                <Image
                  source={require('@/assets/icons/company-signup/file-arrow-up.svg')}
                  style={{ width: 24, height: 24 }}
                />
              )}
            </View>
            {logoFile ? (
              <Text numberOfLines={1} className="font-cairo-bold text-[14px] text-[#111111]">
                {logoFile.name}
              </Text>
            ) : (
              <>
                <Text className="text-center font-cairo-medium text-[14px] leading-[21px] text-[#111111]">
                  <Text className="font-cairo-bold text-[#15304D]">{t('auth.business.tapHere')}</Text> {t('auth.business.toUploadFile')}
                </Text>
                <Text
                  className="w-full text-center font-cairo-medium text-[12px] leading-[14px] text-[#6B6A6A]"
                  style={TEXT_DIR}
                >
                  {t('auth.business.supportedFormats')}
                </Text>
              </>
            )}
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

interface Step3Props extends StepProps {
  // A company picks «التخصص»; an office fills in its licence
  onOpenSpecialtySheet: () => void;
  onOpenActivitySheet: () => void;
  onOpenDatePicker: () => void;
  showDatePicker: boolean;
  onDateChange: (event: any, date?: Date) => void;
  licenseFile: DocumentPicker.DocumentPickerAsset | null;
  pickLicense: () => void;
}

export const SignupStep3: React.FC<Step3Props> = ({
  control,
  type,
  onOpenSpecialtySheet,
  onOpenActivitySheet,
  onOpenDatePicker,
  showDatePicker,
  onDateChange,
  licenseFile,
  pickLicense,
}) =>
  type === 'company' ? (
    // A company's «التخصص» is on step 1 now; kept for safety
    <View className="flex-1">
      <SpecialtyField control={control} onPress={onOpenSpecialtySheet} />
    </View>
  ) : (
  <View className="flex-1">
    <TouchableOpacity activeOpacity={1} onPress={onOpenActivitySheet}>
      <FormInput
        control={control}
        name="licenseActivity"
        displayValue={licenseActivityName}
        label={t('auth.business.licenseActivity')}
        placeholder={t('auth.business.licenseActivityPlaceholder')}
        editable={false}
        pointerEvents="none"
        isRequired={false}
        rightIcon={<Feather name="chevron-down" size={20} color="#6B6A6A" />}
      />
    </TouchableOpacity>

    <FormInput
      control={control}
      name="licenseNumber"
      label={t('auth.business.licenseNumber')}
      placeholder={t('auth.business.licenseNumberPlaceholder')}
    />

    <TouchableOpacity activeOpacity={1} onPress={onOpenDatePicker}>
      <FormInput
        control={control}
        name="licenseExpiry"
        label={t('auth.business.licenseExpiry')}
        placeholder={t('auth.business.licenseExpiryPlaceholder')}
        editable={false}
        pointerEvents="none"
        isRequired={false}
        rightIcon={<Feather name="calendar" size={20} color="#6B6A6A" />}
      />
    </TouchableOpacity>

    {showDatePicker && (
      <DateTimePicker
        value={new Date()}
        mode="date"
        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
        onChange={onDateChange}
        minimumDate={new Date()}
      />
    )}

    <View className="mb-4 w-full">
      <View className="mb-1 flex-row justify-start">
        <Text className="font-cairo-semibold text-sm text-charcoal">
          {t('auth.business.licensePhoto')}
        </Text>
      </View>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={pickLicense}
        className={`h-40 w-full items-center justify-center rounded-3xl border-2 border-dashed ${licenseFile ? 'border-[#22C55E] bg-green-50' : 'border-gray-200 bg-white'}`}
      >
        {licenseFile ? (
          <>
            <Feather
              name="check-circle"
              size={28}
              color="#22C55E"
              className="mb-2"
            />
            <Text className="mb-1 font-bold text-[#111111]">
              {licenseFile.name}
            </Text>
          </>
        ) : (
          <>
            <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-[#F0F5FA]">
              <Feather name="file-text" size={22} color="#15304D" />
            </View>
            <Text className="mb-1 font-cairo-medium text-sm text-charcoal">
              <Text className="font-cairo-bold text-[#15304D]">{t('auth.business.tapHere')}</Text>{' '}
              {t('auth.business.toUploadPhotoOrVideo')}
            </Text>
            <Text className="font-cairo-medium text-xs text-slate-400" style={TEXT_DIR}>
              {uploadFormatsHint()}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  </View>
);
