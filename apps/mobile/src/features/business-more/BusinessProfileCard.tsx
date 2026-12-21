import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { VerifyBadgeIcon } from '@/assets/icons/more';
import ProfilePhotoZoom from '@/shared/components/profile/ProfilePhotoZoom';
import Avatar from '@/shared/components/ui/Avatar';
import { SafeLinearGradient } from '@/shared/components/ui/SafeLinearGradient';
import { t } from '@/shared/i18n';
import { DEFAULT_COVERS } from '@/shared/utils/defaultProfileImages';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

import {
  CHIP_CHEVRON,
  EDIT_ICON,
  LICENSE_ICON,
  LOCATION_ICON,
  ONLINE_DOT,
} from './icons';

export interface BusinessProfileCardProps {
  // Its default pictures, until it has its own
  type: 'COMPANY' | 'OFFICE';
  displayName: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  // «مكتب» / «شركة»: opens «اختر الملف الشخصي»
  accountTypeLabel: string;
  isVerified?: boolean;
  licenseNumber?: string | null;
  description?: string | null;
  location?: string | null;
  onOpenAccountSelector: () => void;
  onEditPress: () => void;
  // Beside تعديل: the «طلب التوثيق» button
  secondaryAction?: ReactNode;
}

// The cover runs under the status bar: 150 in the 375 frame, 50 of it the
// status bar (Figma 11312:196306)
const COVER_BELOW_STATUS = 100;
const AVATAR = 64;

/**
 * The company's / office's card at the top of «المزيد» (Figma
 * 11312:196301): the cover fading to white, the round logo with its dot,
 * the name with the account chip, the licence, the bio, the place, then
 * تعديل and «طلب توثيق». Empty rows are left out: never made-up details.
 */
export default function BusinessProfileCard({
  type,
  displayName,
  avatarUrl,
  coverUrl,
  accountTypeLabel,
  isVerified = false,
  licenseNumber,
  description,
  location,
  onOpenAccountSelector,
  onEditPress,
  secondaryAction,
}: BusinessProfileCardProps) {
  const { top } = useSafeAreaInsets();
  const coverHeight = top + COVER_BELOW_STATUS;

  return (
    <View
      testID="business-profile-card"
      className="w-full rounded-[8px] bg-white"
      style={{
        shadowColor: '#3D3D3D',
        shadowOpacity: 0.25,
        shadowRadius: 1.5,
        shadowOffset: { width: 0, height: 0 },
        elevation: 1,
      }}
    >
      {/* Cover (a default without one), fading to white over its last 56 */}
      <View
        testID="profile-card-cover"
        className="w-full overflow-hidden rounded-t-[8px] bg-[#15304D]"
        style={{ height: coverHeight }}
      >
        <Image
            testID="profile-card-cover-image"
            source={coverUrl ? { uri: coverUrl } : DEFAULT_COVERS[type]}
            contentFit="cover"
            // The default's words are at its left edge
            contentPosition={coverUrl ? 'center' : 'left'}
            cachePolicy="memory-disk"
            transition={200}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />
        <SafeLinearGradient
          colors={['rgba(255,255,255,0)', '#FFFFFF']}
          locations={[0.083, 0.987]}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 56 }}
        />
      </View>

      {/* The logo: 15 from the right, overlapping the cover by 37 */}
      <View
        className="absolute"
        style={{ top: coverHeight - 37, start: 15, width: AVATAR, height: AVATAR }}
      >
        <View
          className="overflow-hidden rounded-full border-[0.8px] border-white bg-white"
          style={{ width: AVATAR, height: AVATAR }}
        >
          <ProfilePhotoZoom uri={avatarUrl}>
            <Avatar uri={avatarUrl} type={type} name={displayName} />
          </ProfilePhotoZoom>
        </View>
        <Image
          source={ONLINE_DOT}
          style={{ position: 'absolute', start: 9, bottom: 0, width: 12, height: 12 }}
        />
      </View>

      <View className="gap-2 px-4 pb-4" style={{ paddingTop: 28 }}>
        <View className="gap-4">
          <View className="gap-3">
            <View className="gap-2">
              {/* The name on the right, the account chip on the left */}
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1 flex-row items-center gap-1.5">
                  <Text
                    numberOfLines={1}
                    className="shrink font-cairo-bold text-[18px] text-[#111111]"
                    style={TEXT_DIR}
                  >
                    {displayName}
                  </Text>
                  {isVerified ? (
                    <VerifyBadgeIcon size={14} color="#1791E7" />
                  ) : null}
                </View>
                <TouchableOpacity
                  testID="account-type-chip"
                  accessibilityRole="button"
                  activeOpacity={0.7}
                  onPress={onOpenAccountSelector}
                  className="min-w-[72px] flex-row items-center justify-center gap-1.5 rounded-[12px] bg-[#FAF2DB] px-3 py-1"
                >
                  {/* The label, then the chevron on its left */}
                  <Text className="font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] text-[#15304D]">
                    {accountTypeLabel}
                  </Text>
                  <Image
                    source={CHIP_CHEVRON}
                    style={{ width: 16, height: 16, transform: [{ rotate: '-90deg' }] }}
                  />
                </TouchableOpacity>
              </View>

              {licenseNumber ? (
                <View className="flex-row items-center gap-0.5">
                  <View className="h-3.5 w-3.5 items-center justify-center">
                    <Image
                      source={LICENSE_ICON}
                      style={{ width: 11.375, height: 12.5417 }}
                    />
                  </View>
                  <Text
                    testID="profile-card-license"
                    className="flex-1 font-cairo-medium text-[14px] leading-[21px] text-[#111111]"
                    style={TEXT_DIR}
                  >
                    {t('officeApp.profile.licenseLine', { n: licenseNumber })}
                  </Text>
                </View>
              ) : null}
            </View>

            {description ? (
              <Text
                testID="profile-card-description"
                className="font-cairo text-[14px] leading-[21px] text-[#6B6A6A]"
                style={CONTENT_TEXT}
              >
                {description}
              </Text>
            ) : null}
          </View>

          {location ? (
            <View className="flex-row items-center gap-0.5">
              <View className="h-3.5 w-3.5 items-center justify-center">
                <Image
                  source={LOCATION_ICON}
                  style={{ width: 11.3766, height: 12.5417 }}
                />
              </View>
              <Text
                testID="profile-card-location"
                className="flex-1 font-cairo text-[13px] leading-[19.5px] text-[#6B6A6A]"
                style={TEXT_DIR}
              >
                {location}
              </Text>
            </View>
          ) : null}
        </View>

        {/* تعديل on the right, «طلب توثيق» on the left */}
        <View className="w-full flex-row items-center gap-2 pt-1.5">
          <TouchableOpacity
            testID="profile-card-edit"
            accessibilityRole="button"
            activeOpacity={0.7}
            onPress={onEditPress}
            className="h-9 flex-1 flex-row items-center justify-center gap-1.5 rounded-[24px] bg-[#15304D] px-2"
          >
            {/* The pencil right of the label (first in RTL) */}
            <Image source={EDIT_ICON} style={{ width: 16, height: 16 }} />
            <Text className="font-cairo-semibold text-[14px] tracking-[0.28px] text-white">
              {t('officeApp.edit')}
            </Text>
          </TouchableOpacity>
          {secondaryAction}
        </View>
      </View>
    </View>
  );
}
