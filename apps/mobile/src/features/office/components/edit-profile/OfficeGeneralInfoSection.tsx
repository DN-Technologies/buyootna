import { Image } from 'expo-image';
import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

import { LocationPinIcon } from '@/assets/icons/more';
import { EDIT_ICONS } from '@/features/business-edit-profile/icons';
import PhoneCodeHint, {
  type PhoneCodeState,
} from '@/features/business-edit-profile/PhoneCodeHint';
import MapPickerModal from '@/shared/components/map/MapPickerModal';
import IdentityContactPhone from '@/shared/components/profile/IdentityContactPhone';
import WorkingHoursField from '@/shared/components/profile/WorkingHoursField';
import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { ABOUT_MAX_LENGTH } from '@/shared/utils/location';
import { CONTENT_TEXT, INPUT_ALIGN, INPUT_DIR, TEXT_DIR } from '@/shared/utils/rtlText';

interface OfficeGeneralInfoSectionProps {
  name: string;
  setName: (val: string) => void;
  email: string;
  setEmail: (val: string) => void;
  phone: string;
  setPhone: (val: string) => void;
  hqLocation: string;
  setHqLocation: (val: string) => void;
  // The address's map pin, saved with it (the profile opens the map there)
  hqPin?: { latitude: number; longitude: number } | null;
  setHqPin?: (pin: { latitude: number; longitude: number }) => void;
  about: string;
  setAbout: (val: string) => void;
  // مواعيد العمل as JSON text (WorkingDay[]); '' when not set
  workingHours: string;
  setWorkingHours: (val: string) => void;
  // «ارسال رمز التحقق» under the phone (a new number is proven first)
  phoneCodeState: PhoneCodeState;
  onSendPhoneCode: () => void;
}

export default function OfficeGeneralInfoSection({
  name,
  setName,
  email,
  setEmail,
  phone,
  setPhone,
  hqLocation,
  setHqLocation,
  hqPin,
  setHqPin,
  about,
  setAbout,
  workingHours,
  setWorkingHours,
  phoneCodeState,
  onSendPhoneCode,
}: OfficeGeneralInfoSectionProps) {
  // المقر الرئيسي's map
  const [showMap, setShowMap] = useState(false);
  return (
    <View>
      <Text
        className="mb-5 font-cairo-bold text-[17px] leading-[25.5px] text-black"
        style={TEXT_DIR}
      >
        {t('office.about')}
      </Text>

      {/* Figma 11312:199268: 20 between fields, 12 under each label */}
      <View className="gap-5">
        {/* Field: الاسم */}
        <View>
          <Text
            className="mb-3 font-cairo-medium text-[14px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('officeApp.profile.name')}
          </Text>
          <View className="h-[46px] rounded-[8px] border border-[#ECECEC] bg-white px-3 justify-center">
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('officeApp.profile.officeName')}
              placeholderTextColor="#979797"
              textAlign={INPUT_ALIGN}
              className="font-cairo-regular text-[14px] text-[#111111]"
              style={CONTENT_TEXT}
            />
          </View>
        </View>

        {/* Field: البريد الالكتروني */}
        <View>
          <Text
            className="mb-3 font-cairo-medium text-[14px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('officeApp.profile.email')}
          </Text>
          <View className="h-[46px] rounded-[8px] border border-[#ECECEC] bg-white px-3 justify-center">
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={t('officeApp.profile.emailLabel')}
              placeholderTextColor="#979797"
              keyboardType="email-address"
              autoCapitalize="none"
              textAlign={INPUT_ALIGN}
              className="font-cairo-regular text-[14px] text-[#111111]"
              style={{ writingDirection: 'ltr' }}
            />
          </View>
        </View>

        {/* Field: رقم الهاتف (RTL-First: Phone on Right, +965 on Left) */}
        <View>
          <Text
            className="mb-3 font-cairo-medium text-[14px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('officeApp.phone')}
          </Text>
          <View className="flex-row items-center gap-2">
            {/* Visual Right (Child 0): Phone Number Input */}
            <View className="h-[46px] flex-1 rounded-[8px] border border-[#ECECEC] bg-white px-3 justify-center">
              <TextInput
                value={phone}
                onChangeText={(text) => (setPhone)(latinDigits(text))}
                placeholder={t('officeApp.phone')}
                placeholderTextColor="#979797"
                keyboardType="phone-pad"
                textAlign={INPUT_ALIGN}
                className="font-cairo-regular text-[14px] text-[#111111]"
                style={{ writingDirection: 'ltr' }}
              />
            </View>

            {/* Visual Left (Child 1): +965 Country Selector Pill */}
            <View className="h-[46px] flex-row items-center justify-center gap-1.5 rounded-[8px] border border-[#ECECEC] bg-white px-3">
              <Text className="font-cairo-regular text-[14px] text-[#979797]">
                +965
              </Text>
              <Image
                source={EDIT_ICONS.countryChevron}
                style={{ width: 9.33333, height: 5.33333 }}
              />
            </View>
          </View>
          <PhoneCodeHint state={phoneCodeState} onSend={onSendPhoneCode} />
        </View>

        {/* رقم التواصل: the account's phone or the office's own line.
            No WhatsApp: offices are reached by phone or in-app chat */}
        <IdentityContactPhone />

        {/* Field: المقر الرئيسي */}
        <View>
          <Text
            className="mb-3 font-cairo-medium text-[14px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('officeApp.profile.hq')}
          </Text>
          {/* Picked on the map, like the company's */}
          <TouchableOpacity
            testID="hq-location-field"
            activeOpacity={0.7}
            onPress={() => setShowMap(true)}
            className="h-[46px] flex-row items-center justify-between gap-2 rounded-[8px] border border-[#ECECEC] bg-white px-3"
          >
            <Text
              numberOfLines={1}
              className={`flex-1 font-cairo-regular text-[14px] leading-[22px] ${hqLocation ? 'text-[#111111]' : 'text-[#979797]'}`}
              style={TEXT_DIR}
            >
              {hqLocation || t('officeApp.profile.pickHq')}
            </Text>
            <LocationPinIcon size={16} color="#15304D" />
          </TouchableOpacity>
          <MapPickerModal
            visible={showMap}
            onClose={() => setShowMap(false)}
            onConfirm={(addressName, lat, lng) => {
              setHqLocation(addressName);
              setHqPin?.({ latitude: lat, longitude: lng });
              setShowMap(false);
            }}
            initialLat={hqPin?.latitude}
            initialLng={hqPin?.longitude}
            initialAddressLabel={hqLocation || undefined}
          />
        </View>

        {/* Field: نبذة عن الشركة / المكتب (Multiline Textarea) */}
        <View>
          <Text
            className="mb-3 font-cairo-medium text-[14px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('officeApp.profile.bio')}
          </Text>
          <View className="min-h-[110px] rounded-[8px] border border-[#ECECEC] bg-white p-3">
            <TextInput
              value={about}
              onChangeText={setAbout}
              multiline
              numberOfLines={4}
              maxLength={ABOUT_MAX_LENGTH}
              placeholder={t('officeApp.profile.bioPlaceholder')}
              placeholderTextColor="#979797"
              textAlign={INPUT_ALIGN}
              className="font-cairo-regular text-[14px] leading-[22px] text-[#111111]"
              style={{
                ...INPUT_DIR,
                minHeight: 85,
              }}
            />
          </View>
        </View>

        {/* Field: مواعيد العمل (day by day, like WhatsApp Business) */}
        <WorkingHoursField
          value={workingHours}
          onChange={(week) => setWorkingHours(JSON.stringify(week))}
          labelClassName="mb-3 font-cairo-medium text-[14px] text-[#111111]"
        />
      </View>
    </View>
  );
}
