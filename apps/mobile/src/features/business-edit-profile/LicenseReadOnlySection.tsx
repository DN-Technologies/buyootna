import { Image } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

import { t } from '@/shared/i18n';
import { formatArabicDate } from '@/shared/utils/helpers/property';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { EDIT_ICONS } from './icons';

export interface LicenseInfo {
  activity?: string | null;
  number?: string | null;
  expiry?: string | null;
  fileUrl?: string | null;
}

const isImage = (url: string) => !/\.pdf(\?|$)/i.test(url);

function ReadOnlyField({
  label,
  value,
  icon,
  testID,
}: {
  label: string;
  value?: string | null;
  icon?: { source: number; width: number; height: number };
  testID: string;
}) {
  return (
    <View className="gap-3">
      <Text
        className="font-cairo-medium text-[14px] leading-[21px] text-[#111111]"
        style={TEXT_DIR}
      >
        {label}
      </Text>
      <View
        testID={testID}
        accessibilityState={{ disabled: true }}
        className="h-[46px] flex-row items-center justify-between gap-2 rounded-[8px] border-[0.5px] border-[#ECECEC] bg-white px-3"
      >
        <Text
          numberOfLines={1}
          className="flex-1 font-cairo text-[14px] leading-[21px] text-[#979797]"
          style={TEXT_DIR}
        >
          {value || '—'}
        </Text>
        {icon ? (
          <Image
            source={icon.source}
            style={{ width: icon.width, height: icon.height }}
          />
        ) : null}
      </View>
    </View>
  );
}

/**
 * «الرخصة» on «تعديل الملف الشخصي» (Figma 11312:199287), read only: the
 * licence is changed through «طلب التوثيق» so the admin reviews every
 * change (owner). The photo box opens that page.
 */
export default function LicenseReadOnlySection({
  license,
  onUpdateLicense,
}: {
  license: LicenseInfo;
  // «طلب التوثيق», or its renewal once verified
  onUpdateLicense: () => void;
}) {
  return (
    <View testID="license-section" className="gap-5">
      <Text
        className="font-cairo-bold text-[17px] leading-[25.5px] text-black"
        style={TEXT_DIR}
      >
        {t('officeApp.profile.license')}
      </Text>

      <ReadOnlyField
        label={t('officeApp.profile.activity')}
        value={license.activity}
        testID="license-activity"
        icon={{ source: EDIT_ICONS.activity, width: 18, height: 18 }}
      />
      <ReadOnlyField
        label={t('auth.business.licenseNumber')}
        value={license.number}
        testID="license-number"
      />
      <ReadOnlyField
        label={t('officeApp.profile.expiry')}
        value={formatArabicDate(license.expiry)}
        testID="license-expiry"
        icon={{ source: EDIT_ICONS.calendar, width: 18, height: 18 }}
      />

      <View className="gap-3">
        <Text
          className="font-cairo-medium text-[14px] leading-[21px] text-black"
          style={TEXT_DIR}
        >
          {t('officeApp.profile.photo')}
        </Text>
        <View className="gap-2">
          {license.fileUrl && isImage(license.fileUrl) ? (
            <Image
              testID="license-photo"
              source={{ uri: license.fileUrl }}
              contentFit="cover"
              style={{ width: '100%', height: 160, borderRadius: 4 }}
            />
          ) : (
            <TouchableOpacity
              testID="license-upload"
              accessibilityRole="button"
              activeOpacity={0.7}
              onPress={onUpdateLicense}
              className="items-center justify-center gap-2 overflow-hidden rounded-[4px] border border-dashed border-[#D7D7D7] bg-white px-6 py-4"
            >
              <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F5F7F9]">
                <Image
                  source={EDIT_ICONS.fileArrowUp}
                  style={{ width: 24, height: 24 }}
                />
              </View>
              <Text className="text-center text-[14px] leading-[21px] text-[#111111]">
                <Text className="font-cairo-bold text-[#15304D]">{t('officeApp.profile.tapHere')}</Text>
                <Text className="font-cairo-medium"> {t('officeApp.profile.toUpload')}</Text>
              </Text>
              <Text className="text-center font-cairo-medium text-[12px] leading-[14.4px] text-[#6B6A6A]">
                {t('officeApp.profile.formats')}
              </Text>
            </TouchableOpacity>
          )}
          <Text
            className="font-cairo-medium text-[12px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('officeApp.profile.licenseVerifies')}
          </Text>
        </View>
      </View>

      {/* Read only here: a change goes through «طلب التوثيق» */}
      <TouchableOpacity
        testID="license-update"
        accessibilityRole="button"
        activeOpacity={0.7}
        onPress={onUpdateLicense}
        className="self-start py-1"
      >
        <Text className="font-cairo-bold text-[13px] text-[#15304D]">
          {t('officeApp.profile.licenseEdit')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
