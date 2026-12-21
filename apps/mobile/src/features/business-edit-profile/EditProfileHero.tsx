import { Image } from 'expo-image';
import { TouchableOpacity, View } from 'react-native';

import Avatar from '@/shared/components/ui/Avatar';
import { t } from '@/shared/i18n';
import { DEFAULT_COVERS } from '@/shared/utils/defaultProfileImages';

import { EDIT_ICONS } from './icons';

const COVER_HEIGHT = 125;
const LOGO = 100;

function CameraButton({
  onPress,
  testID,
  label,
}: {
  onPress: () => void;
  testID: string;
  label: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      activeOpacity={0.8}
      onPress={onPress}
      className="h-8 w-8 items-center justify-center rounded-full border border-white bg-[#15304D]"
    >
      <Image source={EDIT_ICONS.camera} style={{ width: 17.5, height: 15.8334 }} />
    </TouchableOpacity>
  );
}

/**
 * The top of «تعديل الملف الشخصي» (Figma 11312:199254): the cover across
 * the width (125) with its camera on the left, and the round logo (100) on
 * the right overlapping it, with its own camera.
 */
export default function EditProfileHero({
  type,
  coverUri,
  logoUri,
  name,
  onPickCover,
  onPickLogo,
}: {
  // Its default pictures, until it has its own
  type: 'COMPANY' | 'OFFICE';
  coverUri: string | null;
  logoUri?: string | null;
  name?: string | null;
  onPickCover: () => void;
  onPickLogo: () => void;
}) {
  return (
    <View testID="edit-profile-hero" style={{ height: 182 }}>
      <View
        testID="cover-preview"
        className="w-full overflow-hidden bg-[#15304D]"
        style={{ height: COVER_HEIGHT }}
      >
        <Image
            testID="cover-preview-image"
            source={coverUri ? { uri: coverUri } : DEFAULT_COVERS[type]}
            contentFit="cover"
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />
      </View>

      {/* The cover's camera: 10 from the left, 84.6 down */}
      <View className="absolute" style={{ top: 84.6, end: 10 }}>
        <CameraButton
          testID="cover-picker"
          label={t('officeApp.profile.changeCover')}
          onPress={onPickCover}
        />
      </View>

      {/* The logo: 16 from the right, 71.6 down; its camera at its foot */}
      <View
        className="absolute"
        style={{ top: 71.6, start: 16, width: LOGO, height: LOGO }}
      >
        <View
          className="overflow-hidden rounded-full border-2 border-white bg-white"
          style={{ width: LOGO, height: LOGO }}
        >
          <Avatar uri={logoUri} type={type} name={name} />
        </View>
        <View className="absolute" style={{ bottom: 0, start: 5 }}>
          <CameraButton
            testID="logo-picker"
            label={t('officeApp.profile.changeLogo')}
            onPress={onPickLogo}
          />
        </View>
      </View>
    </View>
  );
}
