import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Control, Controller, FieldErrors } from 'react-hook-form';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

import { LocationPinIcon } from '@/assets/icons/more';
import { serviceAreaName } from '@/features/auth/utils/signupOptions';
import PhoneCodeHint, {
  type PhoneCodeState,
} from '@/features/business-edit-profile/PhoneCodeHint';
import EmailField from '@/shared/components/forms/EmailField';
import EmailVerificationHint from '@/shared/components/forms/EmailVerificationHint';
import FieldLabel from '@/shared/components/forms/FieldLabel';
import KuwaitPhoneField from '@/shared/components/forms/KuwaitPhoneField';
import type { ProfileFormData } from '@/shared/components/forms/types';
import MapPickerModal from '@/shared/components/map/MapPickerModal';
import IdentityContactPhone from '@/shared/components/profile/IdentityContactPhone';
import WorkingHoursField from '@/shared/components/profile/WorkingHoursField';
import { t } from '@/shared/i18n';
import { ABOUT_MAX_LENGTH } from '@/shared/utils/location';
import { INPUT_ALIGN, INPUT_ALIGN_CLASS, INPUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';

import type { CompanyIdentityFields } from './useCompanyEditProfile';

// The Figma input look (4410:159865) -- the shared fields adopt it via
// their style-override props so both screens stay visually on-design.
// Figma 11312:199268: the label 12 above its input
const LABEL_CLASS = 'mb-3 font-cairo-medium text-[14px] text-[#111111]';
const INPUT_CLASS =
  `h-[46px] rounded-[8px] border border-[#ECECEC] bg-white px-3 ${INPUT_ALIGN_CLASS} font-cairo-regular text-[14px] text-[#111111]`;
const PILL_CLASS =
  'h-[46px] flex-row items-center justify-center gap-1.5 rounded-[8px] border border-[#ECECEC] bg-white px-3';
const PILL_TEXT_CLASS = 'font-cairo-regular text-[14px] text-[#979797]';

interface CompanyGeneralInfoSectionProps {
  control: Control<ProfileFormData>;
  errors: FieldErrors<ProfileFormData>;
  identity: CompanyIdentityFields;
  setIdentityField: <K extends keyof CompanyIdentityFields>(
    key: K,
    value: CompanyIdentityFields[K],
  ) => void;
  onOpenServiceAreas: () => void;
  // Verification wiring (new email/phone must be proven before saving)
  emailNeedsCode: boolean;
  sendEmailCode: () => void;
  // False for an account that signs in by email: the field shows (اختياري)
  phoneRequired: boolean;
  // «ارسال رمز التحقق» under the phone (a new number is proven first)
  phoneCodeState: PhoneCodeState;
  onSendPhoneCode: () => void;
  // A verified company keeps its name (owner)
  nameLocked?: boolean;
}

export default function CompanyGeneralInfoSection({
  control,
  errors,
  identity,
  setIdentityField,
  onOpenServiceAreas,
  emailNeedsCode,
  sendEmailCode,
  phoneRequired,
  phoneCodeState,
  onSendPhoneCode,
  nameLocked = false,
}: CompanyGeneralInfoSectionProps) {
  // المقر الرئيسي's map
  const [showMap, setShowMap] = useState(false);
  return (
    <View>
      <Text
        className="mb-5 font-cairo-bold text-[17px] leading-[25.5px] text-black"
        style={TEXT_DIR}
      >
        {t('companyApp.profile.about')}
      </Text>

      <View className="gap-5">
        {/* Field: الاسم (company names may contain digits/symbols, so no
            NAME_REGEX here -- unlike the individual NameField) */}
        <View>
          <FieldLabel className={LABEL_CLASS}>{t('officeApp.profile.name')}</FieldLabel>
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, value } }) =>
              nameLocked ? (
                <View
                  testID="edit-name-locked"
                  accessibilityState={{ disabled: true }}
                  className="h-[46px] flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-[#F5F7F9] px-3"
                >
                  <Text
                    numberOfLines={1}
                    className="flex-1 font-cairo-regular text-[14px] text-[#111111]"
                    style={TEXT_DIR}
                  >
                    {value}
                  </Text>
                  <Feather name="lock" size={16} color="#6B6A6A" />
                </View>
              ) : (
                <TextInput
                  value={value}
                  onChangeText={onChange}
                  placeholder={t('companyApp.profile.namePlaceholder')}
                  placeholderTextColor="#979797"
                  textAlign={INPUT_ALIGN}
                  className={INPUT_CLASS}
                />
              )
            }
          />
          {nameLocked && (
            <Text
              className="mt-1.5 font-cairo-regular text-[12px] text-[#6B6A6A]"
              style={{ ...TEXT_DIR, lineHeight: 20 }}
            >
              {t('companyApp.profile.lockedHint')}
            </Text>
          )}
        </View>

        {/* Field: البريد الالكتروني (a new address needs its emailed code) */}
        <EmailField
          control={control}
          errors={errors}
          labelClassName={LABEL_CLASS}
          inputClassName={INPUT_CLASS}
          showOptional={false}
        >
          <EmailVerificationHint
            visible={emailNeedsCode}
            onSend={sendEmailCode}
          />
        </EmailField>

        {/* Field: رقم الهاتف (a new number is proven before saving) */}
        <KuwaitPhoneField
          control={control}
          errors={errors}
          name="phone"
          label={t('officeApp.phone')}
          requiredMessage={t('companyApp.profile.phoneRequired')}
          // Required only when it signs the account in; checked on save
          required={phoneRequired}
          requiredInForm={false}
          labelClassName={LABEL_CLASS}
          inputClassName={INPUT_CLASS}
          pillClassName={PILL_CLASS}
          pillTextClassName={PILL_TEXT_CLASS}
          pillIconColor="#979797"
        >
          <PhoneCodeHint state={phoneCodeState} onSend={onSendPhoneCode} />
        </KuwaitPhoneField>

        {/* رقم التواصل: the account's phone or the company's own line.
            No WhatsApp: companies are reached by phone or in-app chat */}
        <IdentityContactPhone />

        {/* Field: المقر الرئيسي, picked on the map (address + point) */}
        <View>
          <FieldLabel className={LABEL_CLASS}>{t('officeApp.profile.hq')}</FieldLabel>
          <TouchableOpacity
            testID="hq-location-field"
            activeOpacity={0.7}
            onPress={() => setShowMap(true)}
            className="h-[46px] flex-row items-center justify-between gap-2 rounded-[8px] border border-[#ECECEC] bg-white px-3"
          >
            <Text
              numberOfLines={1}
              className={`flex-1 font-cairo-regular text-[14px] leading-[22px] ${identity.hqLocation ? 'text-[#111111]' : 'text-[#979797]'}`}
              style={TEXT_DIR}
            >
              {identity.hqLocation || t('officeApp.profile.pickHq')}
            </Text>
            <LocationPinIcon size={16} color="#15304D" />
          </TouchableOpacity>
          <MapPickerModal
            visible={showMap}
            onClose={() => setShowMap(false)}
            onConfirm={(addressName, lat, lng) => {
              setIdentityField('hqLocation', addressName);
              setIdentityField('latitude', String(lat));
              setIdentityField('longitude', String(lng));
              setShowMap(false);
            }}
            initialLat={identity.latitude ? Number(identity.latitude) : undefined}
            initialLng={identity.longitude ? Number(identity.longitude) : undefined}
            initialAddressLabel={identity.hqLocation || undefined}
          />
        </View>

        {/* Field: مناطق تقديم الخدمة */}
        <View>
          <FieldLabel className={LABEL_CLASS}>{t('companyApp.profile.areas')}</FieldLabel>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onOpenServiceAreas}
            className="h-[46px] flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-white px-3"
          >
            <Text
              numberOfLines={1}
              className={`flex-1 font-cairo-regular text-[14px] leading-[22px] ${identity.serviceAreas ? 'text-[#111111]' : 'text-[#979797]'}`}
              // No textAlign: 'right' (swapped to the left in the app's
              // forced RTL); the rtl writing direction starts it right
              style={TEXT_DIR}
            >
              {identity.serviceAreas ? serviceAreaName(identity.serviceAreas) : t('companyApp.profile.chooseAreas')}
            </Text>
            <Feather name="chevron-down" size={16} color="#111111" />
          </TouchableOpacity>
        </View>

        {/* Field: نبذة عن الشركة (Multiline Textarea) */}
        <View>
          <FieldLabel className={LABEL_CLASS}>{t('companyApp.profile.bio')}</FieldLabel>
          <View className="min-h-[110px] rounded-[8px] border border-[#ECECEC] bg-white p-3">
            <TextInput
              value={identity.about}
              onChangeText={(val) => setIdentityField('about', val)}
              multiline
              numberOfLines={4}
              maxLength={ABOUT_MAX_LENGTH}
              placeholder={t('companyApp.profile.bioPlaceholder')}
              placeholderTextColor="#979797"
              textAlign={INPUT_ALIGN}
              className="font-cairo-regular text-[14px] leading-[22px] text-[#111111]"
              style={{
                ...INPUT_DIR,
                minHeight: 85,
              }}
            />
          </View>
          <Text
            testID="about-counter"
            className="mt-1 font-cairo-medium text-[10px] leading-[16px] text-[#6B6A6A]"
            style={TEXT_DIR}
          >
            {identity.about.length}/{ABOUT_MAX_LENGTH} {t('companyApp.characters')}
          </Text>
        </View>

        {/* Field: مواعيد العمل (day by day, like WhatsApp Business) */}
        <WorkingHoursField
          value={identity.workingHours}
          onChange={(week) =>
            setIdentityField('workingHours', JSON.stringify(week))
          }
          labelClassName={LABEL_CLASS}
        />
      </View>
    </View>
  );
}
